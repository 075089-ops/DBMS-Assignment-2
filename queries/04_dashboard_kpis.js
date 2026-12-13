// 04 - QUERIES BEHIND THE DASHBOARD  (same 8 charts as the Air Quality dashboard)
db = db.getSiblingDB("energy_monitoring_db");
printjson(db.energy_clean.countDocuments());
printjson(db.energy_clean.countDocuments({ Total_Power_kW: { $ne: null } }));
printjson(db.energy_clean.countDocuments({ Solar_Gen_kW: null }));
printjson(db.energy_clean.countDocuments({                                   // Common Sensor Gap      -> 366
  Meter_Sensor_Raw: null, HVAC_Load_kW: null, Lighting_Load_kW: null,
  Appliance_Load_kW: null, Outdoor_Temp_C: null, Humidity_pct: null
}));
printjson(db.energy_clean.aggregate([
  { $match: { Total_Power_kW: { $ne: null } } },
  { $group: { _id: { $hour: "$Date_Time" }, avg_power_kW: { $avg: "$Total_Power_kW" } } },
  { $project: { _id: 0, hour: "$_id", avg_power_kW: { $round: ["$avg_power_kW", 3] } } },
  { $sort: { hour: 1 } }
]).toArray());
printjson(db.energy_clean.aggregate([
  { $match: { Voltage_V: { $ne: null }, Current_A: { $ne: null } } },
  { $group: { _id: { $hour: "$Date_Time" },
      avg_voltage: { $avg: "$Voltage_V" }, avg_current: { $avg: "$Current_A" } } },
  { $project: { _id: 0, hour: "$_id",
      avg_voltage: { $round: ["$avg_voltage", 2] }, avg_current: { $round: ["$avg_current", 2] } } },
  { $sort: { hour: 1 } }
]).toArray());
printjson(db.energy_clean.aggregate([
  { $match: { Outdoor_Temp_C: { $ne: null } } },
  { $group: { _id: { $hour: "$Date_Time" }, avg_temp: { $avg: "$Outdoor_Temp_C" } } },
  { $project: { _id: 0, hour: "$_id", avg_temp: { $round: ["$avg_temp", 2] } } },
  { $sort: { hour: 1 } }
]).toArray());
const sensors = ["Total_Power_kW","Meter_Sensor_Raw","Solar_Gen_kW","HVAC_Load_kW",
  "Lighting_Load_kW","Appliance_Load_kW","Voltage_V","Current_A",
  "Grid_Frequency_Hz","Outdoor_Temp_C","Humidity_pct"];
const grp = { _id: null, total: { $sum: 1 } };
sensors.forEach(s => grp[s] = { $sum: { $cond: [{ $ne: ["$" + s, null] }, 1, 0] } });
printjson(db.energy_clean.aggregate([
  { $group: grp },
  { $project: { _id: 0, rows: { $map: { input: sensors, as: "s", in: {
      Sensor: "$$s",
      Percentage: { $round: [{ $multiply: [{ $divide: [{ $getField: { input: "$$ROOT", field: "$$s" } }, "$total"] }, 100] }, 2] }
  } } } } },
  { $unwind: "$rows" },
  { $replaceRoot: { newRoot: "$rows" } },
  { $sort: { Percentage: -1 } }
]).toArray());
