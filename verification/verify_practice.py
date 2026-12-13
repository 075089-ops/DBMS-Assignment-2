"""Pandas cross-check: the numbers your MongoDB queries should return."""
import pandas as pd
from pathlib import Path
ROOT = Path(__file__).resolve().parent
df = pd.read_csv(ROOT.parent / "dataset/EnergyMonitoring_Practice.csv", parse_dates=["Date_Time"])
sensors = list(df.columns[3:])
gap_cols = ["Meter_Sensor_Raw","HVAC_Load_kW","Lighting_Load_kW","Appliance_Load_kW","Outdoor_Temp_C","Humidity_pct"]
out = []
p = out.append
p("== DASHBOARD KPIs ==")
p(f"Total records: {len(df)}")
p(f"Valid Total_Power readings: {df.Total_Power_kW.notna().sum()}")
p(f"Missing Solar readings: {df.Solar_Gen_kW.isna().sum()}")
p(f"Common sensor gap records: {df[gap_cols].isna().all(axis=1).sum()}")
p("\n== SENSOR AVAILABILITY % ==")
p((df[sensors].notna().mean()*100).round(2).sort_values(ascending=False).to_string())
p("\n== AVG TOTAL POWER BY HOUR (kW) ==")
p(df.groupby(df.Date_Time.dt.hour).Total_Power_kW.mean().round(3).to_string())
p("\n== TOP 5 PEAK HOURS ==")
p(df.groupby(df.Date_Time.dt.hour).Total_Power_kW.mean().round(3).sort_values(ascending=False).head(5).to_string())
p("\n== MONTHLY TOTAL kWh (valid readings) ==")
m = df.groupby(df.Date_Time.dt.to_period("M")).Total_Power_kW.agg(["sum","count"]).round(2)
p(m.to_string())
p("\n== WEEKEND vs WEEKDAY AVG kW ==")
p(df.groupby(df.Date_Time.dt.dayofweek>=5).Total_Power_kW.mean().round(3).rename({False:"Weekday",True:"Weekend"}).to_string())
p("\n== AVG LOAD SPLIT (kW) ==")
s = df[["HVAC_Load_kW","Lighting_Load_kW","Appliance_Load_kW"]].mean()
p(s.round(3).to_string()); p((s/s.sum()*100).round(1).to_string())
p("\n== HVAC BY TEMP BUCKET ==")
b = pd.cut(df.Outdoor_Temp_C,[-100,15,20,25,30,35,100],right=False)
p(df.groupby(b,observed=True).HVAC_Load_kW.agg(["mean","count"]).round(3).to_string())
p("\n== OUTAGE BLOCKS (hours, longest first) ==")
g = df[gap_cols].isna().all(axis=1)
blk = (g & ~g.shift(fill_value=False)).cumsum()[g]
p(df[g].groupby(blk).size().sort_values(ascending=False).to_list())
p("\n== PARTIAL DROPOUTS (sensor null while meter raw present) ==")
for c in ["Total_Power_kW","Voltage_V","Current_A"]:
    p(f"{c}: {(df[c].isna() & df.Meter_Sensor_Raw.notna()).sum()}")
p("\n== VOLTAGE OUTSIDE 218.5-241.5 V ==")
p(int(((df.Voltage_V<218.5)|(df.Voltage_V>241.5)).sum()))
txt = "\n".join(map(str,out)); (ROOT / "practice_results.txt").write_text(txt, encoding="utf-8"); print(txt)
