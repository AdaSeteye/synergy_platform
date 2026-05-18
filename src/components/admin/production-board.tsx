"use client";

import { useState } from "react";
import { StatusBadge } from "@/components/ui/badge";

type Task = {
  id: string;
  title: string;
  status: string;
  progress: number;
  assignedTo: string | null;
  order: { number: string; customer: { name: string } };
};

export function ProductionBoard({ tasks: initial }: { tasks: Task[] }) {
  const [tasks, setTasks] = useState(initial);

  const update = async (
    taskId: string,
    patch: { status?: string; progress?: number }
  ) => {
    const res = await fetch("/api/production", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ taskId, ...patch }),
    });
    if (res.ok) {
      const { task } = await res.json();
      setTasks((t) => t.map((x) => (x.id === taskId ? { ...x, ...task } : x)));
    }
  };

  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {tasks.map((task) => (
        <div key={task.id} className="glass rounded-xl p-5">
          <div className="mb-2 flex items-start justify-between gap-2">
            <h3 className="font-medium text-steel-100">{task.title}</h3>
            <StatusBadge status={task.status} />
          </div>
          <p className="text-xs text-steel-500">
            Order {task.order.number} · {task.order.customer.name}
          </p>
          <div className="mt-4">
            <div className="mb-1 flex justify-between text-xs text-steel-400">
              <span>Progress</span>
              <span>{task.progress}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-steel-800">
              <div
                className="h-full bg-accent-500 transition-all"
                style={{ width: `${task.progress}%` }}
              />
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                update(task.id, { status: "IN_PROGRESS", progress: 25 })
              }
              className="btn-ghost py-1 text-xs"
            >
              Start
            </button>
            <button
              type="button"
              onClick={() => update(task.id, { progress: 50 })}
              className="btn-ghost py-1 text-xs"
            >
              50%
            </button>
            <button
              type="button"
              onClick={() =>
                update(task.id, { status: "COMPLETED", progress: 100 })
              }
              className="btn-primary py-1 text-xs"
            >
              Complete
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
