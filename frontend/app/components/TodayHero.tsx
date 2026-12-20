"use client";

import Link from "next/link";
import { Droplets, Dumbbell, MessageCircle, Plus, Sparkles, Utensils } from "lucide-react";

type Props = {
  ready: boolean;
  hasProfile: boolean;
  greeting: string;
  name: string;
  calories: number;
  calorieTarget: number;
  burned: number;
  protein: number;
  proteinTarget: number;
  carbs: number;
  carbsTarget: number;
  fat: number;
  fatTarget: number;
  water: number;
  waterTarget: number;
  mealCount: number;
  onSetupProfile: () => void;
  onAddWater: () => void;
};

const r1 = (n: number) => Math.round((Number(n) || 0) * 10) / 10;

function nextStep(p: Props): { title: string; body: string; action?: { label: string; run: () => void } } {
  if (!p.hasProfile) {
    return {
      title: "Set up your profile",
      body: "Add your height, weight and goal so your daily targets are calculated for you.",
      action: { label: "Set up profile", run: p.onSetupProfile },
    };
  }
  if (p.mealCount === 0) {
    return {
      title: "Log your first meal",
      body: "Search a food or snap a photo. Today's numbers start from there.",
      action: { label: "Log a meal", run: () => window.dispatchEvent(new Event("nutrisync-quickadd")) },
    };
  }
  const proteinLeft = p.proteinTarget - p.protein;
  if (proteinLeft > 15) {
    return {
      title: `${Math.round(proteinLeft)} g of protein to go`,
      body: "Eggs, paneer, dal, curd or chicken will close the gap.",
      action: { label: "Log a meal", run: () => window.dispatchEvent(new Event("nutrisync-quickadd")) },
    };
  }
  if (p.waterTarget && p.water < p.waterTarget * 0.5) {
    return {
      title: "Drink some water",
      body: `You are at ${r1(p.water)} of ${r1(p.waterTarget)} L today.`,
      action: { label: "Add 250 ml", run: p.onAddWater },
    };
  }
  return { title: "You are on track", body: "Nothing needs your attention right now." };
}

function MacroRow({ label, value, target, unit, tone }: { label: string; value: number; target: number; unit: string; tone: string }) {
  const pct = target ? Math.min(100, (value / target) * 100) : 0;
  return (
    <div className="th-macro">
      <div className="th-macro-top">
        <span>{label}</span>
        <span className="tabular">
          <b>{r1(value)}</b> / {r1(target)} {unit}
        </span>
      </div>
      <div className="th-track" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={target || 0} aria-valuenow={r1(value)}>
        <span className={`th-fill ${tone}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function TodayHero(p: Props) {
  const R = 78;
  const C = 2 * Math.PI * R;
  const pct = p.calorieTarget ? Math.min(1, p.calories / p.calorieTarget) : 0;
  const left = Math.round(p.calorieTarget - p.calories);
  const over = left < 0;
  const step = nextStep(p);

  return (
    <section className={`today-hero${p.ready ? "" : " is-loading"}`} aria-label="Today at a glance">
      <div className="th-head">
        <h1>
          {p.greeting}, {p.name}
        </h1>
        <p>Here is where your day stands.</p>
      </div>

      <div className="th-grid">
        <div className="th-card th-ring-card">
          <div className="th-ring">
            <svg viewBox="0 0 200 200" aria-hidden="true">
              <circle cx="100" cy="100" r={R} className="th-ring-bg" />
              <circle
                cx="100"
                cy="100"
                r={R}
                className={`th-ring-fg${over ? " is-over" : ""}`}
                strokeDasharray={C}
                strokeDashoffset={C * (1 - pct)}
                transform="rotate(-90 100 100)"
              />
            </svg>
            <div className="th-ring-label">
              <b className="tabular">{Math.abs(left)}</b>
              <span>{over ? "kcal over" : "kcal left"}</span>
            </div>
          </div>
          <dl className="th-ring-facts">
            <div><dt>Eaten</dt><dd className="tabular">{Math.round(p.calories)}</dd></div>
            <div><dt>Goal</dt><dd className="tabular">{Math.round(p.calorieTarget)}</dd></div>
            <div><dt>Burned</dt><dd className="tabular">{Math.round(p.burned)}</dd></div>
          </dl>
        </div>

        <div className="th-card th-macros">
          <MacroRow label="Protein" value={p.protein} target={p.proteinTarget} unit="g" tone="protein" />
          <MacroRow label="Carbs" value={p.carbs} target={p.carbsTarget} unit="g" tone="carbs" />
          <MacroRow label="Fat" value={p.fat} target={p.fatTarget} unit="g" tone="fat" />
          <MacroRow label="Water" value={p.water} target={p.waterTarget} unit="L" tone="water" />
        </div>

        <div className="th-card th-next">
          <div className="th-next-icon"><Sparkles size={18} /></div>
          <h2>{step.title}</h2>
          <p>{step.body}</p>
          {step.action && (
            <button type="button" className="th-btn" onClick={step.action.run}>
              {step.action.label}
            </button>
          )}
        </div>
      </div>

      <div className="th-actions" role="group" aria-label="Quick actions">
        <button type="button" onClick={() => window.dispatchEvent(new Event("nutrisync-quickadd"))}>
          <Utensils size={18} /> Log food
        </button>
        <button type="button" onClick={p.onAddWater}>
          <Droplets size={18} /> Add water
        </button>
        <Link href="/chat"><MessageCircle size={18} /> Ask coach</Link>
        <Link href="/workout"><Dumbbell size={18} /> Start workout</Link>
        <Link href="/log"><Plus size={18} /> Full food log</Link>
      </div>
    </section>
  );
}
