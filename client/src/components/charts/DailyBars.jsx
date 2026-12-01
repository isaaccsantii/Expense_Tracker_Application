import { Bar, BarChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { money, moneyShort, shortDate } from "../../utils.js";

function DayTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const day = payload[0].payload;
  return (
    <div className="chart-tooltip">
      <div className="fw-semibold">{shortDate(day.date)}</div>
      <div>{money(day.total)} · {day.count} {day.count === 1 ? "expense" : "expenses"}</div>
      {day.count > 0 && <div className="text-muted">Click to see them</div>}
    </div>
  );
}

// Bar chart of daily totals for the month, with a dashed line at the daily average.
// Each day gets a full-height transparent background bar that shares the click handler, so a click
// or tap anywhere in a day's column works, even when its bar is only a few pixels tall next to rent day.
export default function DailyBars({ days, average, onSelect }) {
  const data = days.map((d) => ({ ...d, day: Number(d.date.slice(8, 10)) }));

  function handleClick(bar) {
    const day = bar?.payload ?? bar;
    if (day?.count > 0) onSelect(day);
  }

  return (
    <figure className="mb-0 clickable">
      <ResponsiveContainer width="100%" height={250}>
        <BarChart data={data} margin={{ top: 16, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="#e9ece8" />
          <XAxis dataKey="day" tickLine={false} axisLine={{ stroke: "#ced4cf" }} tick={{ fontSize: 12 }} minTickGap={6} />
          <YAxis tickFormatter={moneyShort} width={56} tickLine={false} axisLine={false} tick={{ fontSize: 12 }} />
          <Tooltip content={<DayTooltip />} cursor={{ fill: "rgba(27, 107, 79, 0.08)" }} />
          {average > 0 && (
            <ReferenceLine y={average} stroke="#5f6b66" strokeDasharray="4 4" ifOverflow="extendDomain" />
          )}
          <Bar dataKey="total" fill="#1b6b4f" radius={[3, 3, 0, 0]} activeBar={{ fill: "#135239" }} isAnimationActive={false}
               background={{ fill: "transparent" }} onClick={handleClick} />
        </BarChart>
      </ResponsiveContainer>
      <figcaption className="visually-hidden">
        Daily totals: {data.filter((d) => d.count > 0).map((d) => `${shortDate(d.date)} ${money(d.total)}`).join(", ")}.
      </figcaption>
    </figure>
  );
}
