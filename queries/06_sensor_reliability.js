// 06 - SENSOR RELIABILITY ANALYSIS
db = db.getSiblingDB("energy_monitoring_db");

const GAP = { Meter_Sensor_Raw: null, HVAC_Load_kW: null, Lighting_Load_kW: null,
              Appliance_Load_kW: null, Outdoor_Temp_C: null, Humidity_pct: null };

// R1. Partial dropouts: reading missing while raw meter reading exists
printjson(db.energy_clean.countDocuments({ Total_Power_kW: null, Meter_Sensor_Raw: { $ne: null } }));
printjson(db.energy_clean.countDocuments({ Voltage_V: null,      Meter_Sensor_Raw: { $ne: null } }));
printjson(db.energy_clean.countDocuments({ Current_A: null,      Meter_Sensor_Raw: { $ne: null } }));

// R2. Outage blocks: consecutive records with six selected readings missing (needs MongoDB 5.0+)
printjson(db.energy_clean.aggregate([
  { $sort: { Date_Time: 1 } },
  { $addFields: { isGap: { $and: [
      { $eq: ["$Meter_Sensor_Raw", null] }, { $eq: ["$HVAC_Load_kW", null] },
      { $eq: ["$Lighting_Load_kW", null] }, { $eq: ["$Appliance_Load_kW", null] },
      { $eq: ["$Outdoor_Temp_C", null] },   { $eq: ["$Humidity_pct", null] } ] } } },
  { $setWindowFields: { sortBy: { Date_Time: 1 },
      output: { prevGap: { $shift: { output: "$isGap", by: -1, default: false } } } } },
  { $addFields: { blockStart: { $and: ["$isGap", { $not: ["$prevGap"] }] } } },
  { $setWindowFields: { sortBy: { Date_Time: 1 },
      output: { blockId: { $sum: { $cond: ["$blockStart", 1, 0] },
                           window: { documents: ["unbounded", "current"] } } } } },
  { $match: { isGap: true } },
  { $group: { _id: "$blockId", gap_start: { $min: "$Date_Time" },
      gap_end: { $max: "$Date_Time" }, gap_records: { $sum: 1 } } },
  { $sort: { gap_records: -1 } }
]).toArray());

// R3. Outage hours per month
printjson(db.energy_clean.aggregate([
  { $match: GAP },
  { $group: { _id: { $dateToString: { format: "%Y-%m", date: "$Date_Time" } }, gap_records: { $sum: 1 } } },
  { $sort: { _id: 1 } }
]).toArray());
printjson(db.energy_clean.aggregate([
  { $group: { _id: null, total: { $sum: 1 },
      Total_Power_kW: { $sum: { $cond: [{ $ne: ["$Total_Power_kW", null] }, 1, 0] } },
      Voltage_V:      { $sum: { $cond: [{ $ne: ["$Voltage_V", null] }, 1, 0] } },
      Current_A:      { $sum: { $cond: [{ $ne: ["$Current_A", null] }, 1, 0] } },
      Solar_Gen_kW:   { $sum: { $cond: [{ $ne: ["$Solar_Gen_kW", null] }, 1, 0] } },
      Meter_Sensor_Raw: { $sum: { $cond: [{ $ne: ["$Meter_Sensor_Raw", null] }, 1, 0] } } } },
  { $project: { _id: 0, rows: { $map: {
      input: ["Total_Power_kW","Voltage_V","Current_A","Solar_Gen_kW","Meter_Sensor_Raw"], as: "s",
      in: { sensor: "$$s", availability_pct: { $round: [{ $multiply: [
            { $divide: [{ $getField: { input: "$$ROOT", field: "$$s" } }, "$total"] }, 100] }, 2] } } } } } },
  { $unwind: "$rows" }, { $replaceRoot: { newRoot: "$rows" } },
  { $addFields: { rating: { $switch: { branches: [
      { case: { $gte: ["$availability_pct", 95] }, then: "Reliable" },
      { case: { $gte: ["$availability_pct", 80] }, then: "Needs attention" } ],
      default: "Unreliable" } } } },
  { $sort: { availability_pct: -1 } }
]).toArray());
