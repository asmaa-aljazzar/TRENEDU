import { useState } from "react";
import DashboardIcon from "./DashboardIcon";

const periods = {
  Daily: {
    points: [["9 am", 1], ["10 am", 2], ["11 am", 1], ["12 pm", 0.5], ["1 pm", 1.5], ["2 pm", 1], ["3 pm", 1]],
    ticks: [2, 1.5, 1, 0.5, 0],
  },
  Weekly: {
    points: [["Mon", 3], ["Tue", 9], ["Wed", 5], ["Thu", 8], ["Fri", 5], ["Sat", 3], ["Sun", 7]],
    ticks: [12, 9, 6, 3, 0],
  },
  Monthly: {
    points: [["Week 1", 18], ["Week 2", 24], ["Week 3", 16], ["Week 4", 12]],
    ticks: [32, 24, 16, 8, 0],
  },
};

export default function LearningActivityChart() {
  const [period, setPeriod] = useState("Weekly");
  const [selected, setSelected] = useState(3);
  const { points, ticks } = periods[period];

  return (
    <section className="dashboard-panel learning-activity" id="activity" aria-labelledby="activity-title">
      <div className="dashboard-panel-head">
        <div>
          <h2 id="activity-title">Learning Activity</h2>
          <p>Time spent learning</p>
        </div>
        <div className="period-controls" role="group" aria-label="Activity period">
          {Object.keys(periods).map((name) => (
            <button type="button" key={name} aria-pressed={period === name}
              onClick={() => { setPeriod(name); setSelected(name === "Weekly" ? 3 : 1); }}>
              {name}
            </button>
          ))}
        </div>
      </div>
      <div className="activity-chart">
        <div className="activity-axis" aria-hidden="true">
          {ticks.map((hours) => <span key={hours}>{hours}h</span>)}
        </div>
        <div className="activity-plot">
          <div className="activity-grid" aria-hidden="true" />
          <ul className="activity-bars">
            {points.map(([day, hours], index) => (
              <li key={day} className="activity-column">
                <div className="activity-track">
                  <button type="button" className="activity-bar" aria-label={day + ", " + hours + " hours"}
                    aria-pressed={index === selected} style={{ "--bar-height": (hours / ticks[0]) * 100 + "%" }}
                    onClick={() => setSelected(index)}>
                    {index === selected && (
                      <span className="activity-tooltip" aria-hidden="true">
                        <DashboardIcon name="clock" size={12} />{hours}h
                      </span>
                    )}
                  </button>
                </div>
                <span className="activity-label">{day}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
