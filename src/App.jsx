import React, { useEffect, useMemo, useState } from "react";

const STORAGE_KEY = "calendario_tasks_v2";

// Helpers de fecha
const fmt = (d) => d.toISOString().slice(0, 10);
const startOfMonth = (d) => new Date(d.getFullYear(), d.getMonth(), 1);
const addMonths = (d, n) => new Date(d.getFullYear(), d.getMonth() + n, 1);
const daysInMonth = (d) =>
  new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();

function Badge({ children }) {
  return (
    <span className="inline-block text-xs px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800">
      {children}
    </span>
  );
}

export default function App() {
  const [month, setMonth] = useState(startOfMonth(new Date()));
  const [tasks, setTasks] = useState({});
  const [openDate, setOpenDate] = useState(null);
  const [q, setQ] = useState("");

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setTasks(JSON.parse(raw));
    } catch (e) {
      console.error(e);
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  }, [tasks]);

  const matrix = useMemo(() => {
    const first = startOfMonth(month);
    const startDay = first.getDay();
    const total = daysInMonth(month);
    const rows = [];
    let cur = 1 - startDay;
    for (let r = 0; r < 6; r++) {
      const row = [];
      for (let c = 0; c < 7; c++) {
        if (cur < 1 || cur > total) row.push(null);
        else row.push(new Date(month.getFullYear(), month.getMonth(), cur));
        cur++;
      }
      rows.push(row);
    }
    return rows;
  }, [month]);

  const tasksFor = (d) => (!d ? [] : tasks[fmt(d)] || []);

  const addTask = (d, text) => {
    if (!d || !text || !text.trim()) return;
    const key = fmt(d);
    const t = {
      id: Date.now().toString(36),
      text: text.trim(),
      done: false,
      createdAt: new Date().toISOString(),
    };
    setTasks((prev) => ({ ...prev, [key]: [t, ...(prev[key] || [])] }));
  };

  const toggle = (d, id) => {
    const key = fmt(d);
    setTasks((prev) => ({
      ...prev,
      [key]: (prev[key] || []).map((x) =>
        x.id === id ? { ...x, done: !x.done } : x
      ),
    }));
  };

  const del = (d, id) => {
    const key = fmt(d);
    setTasks((prev) => {
      const list = (prev[key] || []).filter((x) => x.id !== id);
      const copy = { ...prev };
      if (list.length) copy[key] = list;
      else delete copy[key];
      return copy;
    });
  };

  const monthlyProgress = useMemo(() => {
    const totalDays = daysInMonth(month);
    let total = 0,
      done = 0;
    for (let i = 1; i <= totalDays; i++) {
      const key = fmt(new Date(month.getFullYear(), month.getMonth(), i));
      const list = tasks[key] || [];
      total += list.length;
      done += list.filter((x) => x.done).length;
    }
    return total ? Math.round((done / total) * 100) : 0;
  }, [month, tasks]);

  const exportJSON = () => {
    const blob = new Blob([JSON.stringify(tasks, null, 2)], {
      type: "application/json",
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `calendario-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const importJSON = (file) => {
    const r = new FileReader();
    r.onload = (e) => {
      try {
        const data = JSON.parse(e.target.result);
        setTasks((prev) => ({ ...prev, ...data }));
        alert("Importado correctamente");
      } catch {
        alert("Error al importar");
      }
    };
    r.readAsText(file);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white p-6">
      <div className="max-w-6xl mx-auto">
        <header className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-extrabold">
              Calendario - Marca tareas por día
            </h1>
            <p className="text-sm text-gray-600">
              Haz click en un día para abrir el panel rápido y marcar tareas
              completadas.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-sm">
              Progreso mes: <strong>{monthlyProgress}%</strong>
            </div>
            <button
              className="px-3 py-2 bg-indigo-600 text-white rounded"
              onClick={() => setMonth(startOfMonth(new Date()))}
            >
              Hoy
            </button>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <main className="lg:col-span-2 bg-white shadow rounded p-4">
            <div className="flex justify-between items-center mb-3">
              <div className="flex items-center gap-3">
                <button
                  className="px-3 py-1 rounded bg-gray-100"
                  onClick={() => setMonth(addMonths(month, -1))}
                >
                  {"<"}
                </button>
                <h2 className="text-lg font-semibold capitalize">
                  {month.toLocaleString(undefined, {
                    month: "long",
                    year: "numeric",
                  })}
                </h2>
                <button
                  className="px-3 py-1 rounded bg-gray-100"
                  onClick={() => setMonth(addMonths(month, 1))}
                >
                  {">"}
                </button>
              </div>
              <div className="flex items-center gap-2">
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Buscar tarea..."
                  className="px-3 py-1 border rounded text-sm"
                />
                <button
                  onClick={exportJSON}
                  className="px-3 py-1 bg-green-600 text-white rounded text-sm"
                >
                  Exportar
                </button>
                <label className="px-3 py-1 bg-gray-50 border rounded text-sm cursor-pointer">
                  Importar
                  <input
                    type="file"
                    accept="application/json"
                    className="hidden"
                    onChange={(e) =>
                      e.target.files[0] && importJSON(e.target.files[0])
                    }
                  />
                </label>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-2 text-center text-xs text-gray-600 mb-2">
              {["Dom", "Lun", "Mar", "Mie", "Jue", "Vie", "Sab"].map((d) => (
                <div key={d} className="py-1 font-medium">
                  {d}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-2">
              {matrix.map((row, rIdx) => (
                <React.Fragment key={rIdx}>
                  {row.map((cell, cIdx) => {
                    if (!cell)
                      return (
                        <div
                          key={cIdx}
                          className="h-32 border rounded bg-slate-50"
                        />
                      );
                    const key = fmt(cell);
                    const list = tasks[key] || [];
                    const filtered = q
                      ? list.filter((t) =>
                          t.text.toLowerCase().includes(q.toLowerCase())
                        )
                      : list;
                    const doneCount = list.filter((x) => x.done).length;
                    return (
                      <div
                        key={cIdx}
                        onClick={() => setOpenDate(cell)}
                        className="h-32 border rounded p-2 cursor-pointer flex flex-col justify-between hover:shadow"
                      >
                        <div className="flex justify-between items-start">
                          <div className="font-medium">{cell.getDate()}</div>
                          {list.length > 0 && (
                            <Badge>
                              {doneCount}/{list.length}
                            </Badge>
                          )}
                        </div>
                        <div className="text-xs text-left overflow-hidden">
                          {filtered.slice(0, 3).map((t) => (
                            <div
                              key={t.id}
                              className={`truncate ${
                                t.done ? "line-through text-gray-400" : ""
                              }`}
                            >
                              - {t.text}
                            </div>
                          ))}
                          {list.length > 3 && (
                            <div className="text-xs text-gray-400">
                              +{list.length - 3} más
                            </div>
                          )}
                        </div>
                        <div className="flex justify-end gap-2">
                          <button className="text-xs px-2 py-0.5 bg-blue-50 rounded">
                            Abrir
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </React.Fragment>
              ))}
            </div>
          </main>

          <aside className="bg-white shadow rounded p-4">
            <h3 className="font-medium">Resumen</h3>
            <div className="mt-3 space-y-3 text-sm text-gray-700">
              <div>
                Mes actual:{" "}
                <strong>
                  {month.toLocaleString(undefined, {
                    month: "long",
                    year: "numeric",
                  })}
                </strong>
              </div>
              <div>
                Días con tareas:{" "}
                <strong>
                  {
                    Object.keys(tasks).filter((k) =>
                      k.startsWith(month.toISOString().slice(0, 7))
                    ).length
                  }
                </strong>
              </div>
              <div>
                Progreso: <strong>{monthlyProgress}%</strong>
              </div>
            </div>

            <div className="mt-4">
              <h4 className="font-medium mb-2">Automatizaciones</h4>
              <ul className="text-sm text-gray-600 list-disc pl-5">
                <li>
                  Exportar JSON manualmente y subir a OneDrive. Power Automate
                  puede procesarlo y volcarlo a Excel.
                </li>
                <li>
                  Exportar a Google Drive o integrar una pequeña API para
                  sincronización.
                </li>
                <li>
                  Convertir en PWA (manifest + service worker) para uso offline.
                </li>
              </ul>
            </div>

            <div className="mt-4">
              <h4 className="font-medium">Acciones rápidas</h4>
              <div className="mt-2 flex flex-col gap-2">
                <button
                  className="px-3 py-2 bg-red-50 text-red-700 rounded"
                  onClick={() => {
                    if (confirm("¿Borrar todo?")) setTasks({});
                  }}
                >
                  Borrar todo
                </button>
                <button
                  className="px-3 py-2 bg-indigo-600 text-white rounded"
                  onClick={() =>
                    alert("Puedes exportar y conectar con Power Automate.")
                  }
                >
                  Ayuda Power Automate
                </button>
              </div>
            </div>
          </aside>
        </div>

        {openDate && (
          <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4">
            <div className="bg-white rounded shadow-lg w-full max-w-2xl p-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold">
                  {openDate.toLocaleDateString()}
                </h3>
                <button
                  className="px-2 py-1 bg-gray-100 rounded"
                  onClick={() => setOpenDate(null)}
                >
                  Cerrar
                </button>
              </div>
              <DayPanel
                date={openDate}
                tasks={tasksFor(openDate)}
                onAdd={addTask}
                onToggle={toggle}
                onDelete={del}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function DayPanel({ date, tasks, onAdd, onToggle, onDelete }) {
  const [text, setText] = useState("");
  useEffect(() => setText(""), [date]);
  return (
    <div className="mt-4 grid md:grid-cols-2 gap-4">
      <div>
        <div className="flex gap-2">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                onAdd(date, text);
                setText("");
              }
            }}
            placeholder="Nueva tarea"
            className="flex-1 p-2 border rounded"
          />
          <button
            className="px-3 py-2 bg-blue-600 text-white rounded"
            onClick={() => {
              onAdd(date, text);
              setText("");
            }}
          >
            Añadir
          </button>
        </div>
        <div className="mt-3 space-y-2 max-h-64 overflow-auto">
          {(!tasks || tasks.length === 0) && (
            <div className="text-sm text-gray-500">No hay tareas hoy.</div>
          )}
          {tasks &&
            tasks.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between p-2 border rounded"
              >
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={t.done}
                    onChange={() => onToggle(date, t.id)}
                  />
                  <span className={t.done ? "line-through text-gray-400" : ""}>
                    {t.text}
                  </span>
                </label>
                <div className="flex gap-2">
                  <button
                    className="text-xs px-2 py-1 bg-yellow-50 rounded"
                    onClick={() => {
                      const nt = prompt("Editar tarea", t.text);
                      if (nt !== null) {
                        const key = date.toISOString().slice(0, 10);
                        const store = JSON.parse(
                          localStorage.getItem(STORAGE_KEY) || "{}"
                        );
                        const list = store[key] || [];
                        const updated = list.map((x) =>
                          x.id === t.id ? { ...x, text: nt } : x
                        );
                        store[key] = updated;
                        localStorage.setItem(
                          STORAGE_KEY,
                          JSON.stringify(store)
                        );
                        window.location.reload();
                      }
                    }}
                  >
                    Editar
                  </button>
                  <button
                    className="text-xs px-2 py-1 bg-red-50 rounded"
                    onClick={() => onDelete(date, t.id)}
                  >
                    Eliminar
                  </button>
                </div>
              </div>
            ))}
        </div>
      </div>

      <div>
        <h4 className="font-medium">Resumen</h4>
        <div className="mt-2 text-sm text-gray-700">
          <p>
            Total: <strong>{tasks ? tasks.length : 0}</strong>
          </p>
          <p>
            Hechas:{" "}
            <strong>{tasks ? tasks.filter((t) => t.done).length : 0}</strong>
          </p>
        </div>
        <div className="mt-4">
          <button
            className="w-full px-3 py-2 bg-green-600 text-white rounded"
            onClick={() => {
              const key = date.toISOString().slice(0, 10);
              const store = JSON.parse(
                localStorage.getItem(STORAGE_KEY) || "{}"
              );
              const list = store[key] || [];
              const updated = list.map((x) => ({ ...x, done: true }));
              store[key] = updated;
              localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
              window.location.reload();
            }}
          >
            Marcar todas como hechas
          </button>
        </div>
      </div>
    </div>
  );
}
