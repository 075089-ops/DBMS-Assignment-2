// 05 - ENERGY CONSUMPTION ANALYSIS (business questions)
db = db.getSiblingDB("energy_monitoring_db");
printjson(db.energy_clean.aggregate([
  { $match: { Total_Power_kW: { $ne: null } } },
  { $group: { _id: { $hour: "$Date_Time" }, avg_kW: { $avg: "$Total_Power_kW" } } },
  { $sort: { avg_kW: -1 } }, { $limit: 5 },
  { $project: { _id: 0, hour: "$_id", avg_kW: { $round: ["$avg_kW", 3] } } }
]).toArray());

// Q2. Monthly energy used (kWh = sum of hourly kW) and number of valid readings
printjson(db.energy_clean.aggregate([
  { $match: { Total_Power_kW: { $ne: null } } },
  { $group: { _id: { y: { $year: "$Date_Time" }, m: { $month: "$Date_Time" } },
      total_kWh: { $sum: "$Total_Power_kW" }, readings: { $sum: 1 } } },
  { $sort: { "_id.y": 1, "_id.m": 1 } },
  { $project: { _id: 0, year: "$_id.y", month: "$_id.m", readings: 1, total_kWh: { $round: ["$total_kWh", 2] } } }
]).toArray());

// Q3. Weekday vs weekend average demand  ($dayOfWeek: 1 = Sunday ... 7 = Saturday)
printjson(db.energy_clean.aggregate([
  { $match: { Total_Power_kW: { $ne: null } } },
  { $group: { _id: { $cond: [{ $in: [{ $dayOfWeek: "$Date_Time" }, [1, 7]] }, "Weekend", "Weekday"] },
      avg_kW: { $avg: "$Total_Power_kW" } } },
  { $project: { _id: 0, day_type: "$_id", avg_kW: { $round: ["$avg_kW", 3] } } }
]).toArray());

// Q4. Where does the energy go?  Share of HVAC, lighting and appliances
printjson(db.energy_clean.aggregate([
  { $match: { HVAC_Load_kW: { $ne: null } } },
  { $group: { _id: null, hvac: { $avg: "$HVAC_Load_kW" },
      lighting: { $avg: "$Lighting_Load_kW" }, appliance: { $avg: "$Appliance_Load_kW" } } },
  { $addFields: { sum: { $add: ["$hvac", "$lighting", "$appliance"] } } },
  { $project: { _id: 0,
      hvac_pct:      { $round: [{ $multiply: [{ $divide: ["$hvac", "$sum"] }, 100] }, 1] },
      lighting_pct:  { $round: [{ $multiply: [{ $divide: ["$lighting", "$sum"] }, 100] }, 1] },
      appliance_pct: { $round: [{ $multiply: [{ $divide: ["$appliance", "$sum"] }, 100] }, 1] } } }
]).toArray());

// Q5. How does HVAC load react to outdoor temperature?
printjson(db.energy_clean.aggregate([
  { $match: { Outdoor_Temp_C: { $ne: null }, HVAC_Load_kW: { $ne: null } } },
  { $bucket: { groupBy: "$Outdoor_Temp_C", boundaries: [-100, 15, 20, 25, 30, 35, 100],
      output: { avg_hvac_kW: { $avg: "$HVAC_Load_kW" }, hours: { $sum: 1 } } } }
]).toArray());

// Q6. Ten highest-consumption days
printjson(db.energy_clean.aggregate([
  { $match: { Total_Power_kW: { $ne: null } } },
  { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$Date_Time" } },
      kWh: { $sum: "$Total_Power_kW" }, readings: { $sum: 1 } } },
  { $match: { readings: { $gte: 20 } } },   // ignore days with too many missing readings
  { $sort: { kWh: -1 } }, { $limit: 10 }
]).toArray());
printjson(db.energy_clean.aggregate([
  { $match: { $or: [{ Voltage_V: { $lt: 218.5 } }, { Voltage_V: { $gt: 241.5 } }] } },
  { $group: { _id: { $dateToString: { format: "%Y-%m", date: "$Date_Time" } }, events: { $sum: 1 } } },
  { $sort: { _id: 1 } }
]).toArray());
