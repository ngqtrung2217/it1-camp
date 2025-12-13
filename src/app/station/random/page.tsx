"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { RandomGameSelector } from "@/components/station/RandomGameSelector";
import type { Task } from "@/types/database";

export default function RandomPage() {
  const router = useRouter();

  const handleSelect = (task: Task) => {
    // Navigate directly to game page with taskId
    router.push(`/station/${task.type}/${task.id}`);
  };

  const handleBack = () => {
    router.back();
  };

  const handleHome = () => {
    router.push("/station");
  };

  return (
    <main className="min-h-screen p-4 md:p-8 grid-background">
      <div className="max-w-4xl mx-auto">
        <RandomGameSelector
          onSelect={handleSelect}
          onBack={handleBack}
          onHome={handleHome}
        />
      </div>
    </main>
  );
}
