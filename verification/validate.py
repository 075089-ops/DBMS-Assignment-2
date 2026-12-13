from pathlib import Path
import pandas as pd
import json
x=pd.read_csv(Path(__file__).resolve().parents[1]/'dataset/EnergyMonitoring_Practice.csv')
t=pd.to_datetime(x.Date_Time,errors='coerce')
print(json.dumps(dict(rows=len(x),duplicate_rows=int(x.duplicated().sum()),duplicate_timestamps=int(t.duplicated().sum()),invalid_timestamps=int(t.isna().sum()),non_hourly_intervals=int((t.sort_values().diff().dropna()!=pd.Timedelta(hours=1)).sum()),missing=x.isna().sum().to_dict()),indent=2))
