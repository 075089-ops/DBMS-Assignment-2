// Run in mongosh after importing CSV into energy_raw.
// Replaces energy_clean; preserves energy_raw.
const energyDB = db.getSiblingDB("energy_monitoring_db");
const numericFields = ["Total_Power_kW","Meter_Sensor_Raw","Solar_Gen_kW","HVAC_Load_kW","Lighting_Load_kW","Appliance_Load_kW","Voltage_V","Current_A","Grid_Frequency_Hz","Outdoor_Temp_C","Humidity_pct"];
const fields = {Date_Time: {$convert: {input: "$Date_Time", to: "date", onError: null, onNull: null}}};
for (const f of numericFields) fields[f] = {$convert: {input: "$" + f, to: "double", onError: null, onNull: null}};
energyDB.energy_raw.aggregate([{$set: fields}, {$out: "energy_clean"}]).toArray();
energyDB.energy_clean.createIndex({Date_Time: 1});
printjson({records: energyDB.energy_clean.countDocuments(), validDates: energyDB.energy_clean.countDocuments({Date_Time: {$type: "date"}})});
