# Assignment 2 | Energy Monitoring & Sensor Reliability

Mohd Sameed Qadri — 075089

## 1. Executive summary
This individual assignment investigates energy demand optimisation and monitoring data reliability using 9,357 hourly observations (14 fields), from 1 January 2025 to 25 January 2026. The analysis supports facilities and maintenance managers. The supplied practice dataset has no documented company, original publisher or licence; no real-company attribution is claimed.

## 2. Dataset provenance and model
Source: user-supplied EnergyMonitoring_Practice.csv. Original URL and licence remain unverified; confirm permission before public distribution. One document represents one hourly observation. energy_raw preserves imported values; energy_clean contains converted dates and numeric fields. Date_Time is the logical unique key, indexed for time queries. Date and Time are redundant descriptive fields. No joins are needed because all readings share the same observation grain. UTC is an analysis convention, not a verified source timezone.

## 3. Cleaning and validation
Python checks: 9,357 rows before and after; zero duplicate rows, duplicate timestamps, invalid timestamps, non-hourly intervals, date/time mismatches, negative values in selected power/current/voltage fields and out-of-range humidity values (see validation.json). Missing readings are retained as null rather than zero; no imputation or deletion is performed. Numeric and date conversion is implemented in MongoDB script 03. Raw meter units are unknown. Voltage outside 218.5–241.5 V is flagged for review, not deleted.

## 4. Business problem 1 — Energy consumption optimisation
Decision owner: facilities manager. Which hours, months and equipment should be prioritised for demand management? Script 05 uses $match, $group, $avg, $sum, $sort, $bucket and $project. Peak average demand is 1.797 kW at 18:00; July 2025 has the highest observed monthly energy, 1,144.56 kWh from 617 valid readings. Weekday/weekend averages are 1.319/1.320 kW. HVAC accounts for 44.9% of the sum of average equipment loads, lighting 23.4%, appliances 31.7%. HVAC averages 1.723 kW at 35°C or above versus 0.123 kW at 20–25°C. Two voltage observations exceed the selected band. Recommend scheduling flexible loads away from 18:00, reviewing HVAC schedules and setpoints, and investigating voltage exceptions. Track peak kW, valid-reading coverage and HVAC load after intervention. Savings cannot be quantified without tariffs and a controlled baseline.

## 5. Business problem 2 — Monitoring reliability
Decision owner: maintenance manager. Which channels and monitoring gaps deserve priority investigation? Script 06 uses null filters, $setWindowFields, $shift, $group and availability ratios. Solar availability is 9.77%, total power 82.01%, voltage 82.48%, current 82.45%, and raw meter 96.09%. There are 366 records with six selected channels simultaneously missing, in 12 consecutive blocks; longest 48 hours. Partial missing counts while raw meter exists: power 1,317; voltage 1,273; current 1,276. Recommend checking solar logging configuration and expected daylight coverage first, investigating shared communication gaps, and setting availability alerts. Track valid readings divided by expected observations; use 95% as a proposed review target, not a manufacturer standard. Missing readings do not prove hardware failure or power outages.

## 6. Reproducibility and reconciliation
Python verification was rerun on the supplied CSV. practice_results.txt is the authoritative Python output. Older reference results were excluded because they describe a different dataset. MongoDB scripts are supplied but live MongoDB execution is not verified in this environment. Run them locally and compare outputs to Python before claiming reconciliation. Monthly kWh assumes each hourly kW reading represents one hour; missing values are excluded, so monthly totals are observed energy only. Equipment shares are ratios of mean loads, not measured billing shares. Availability denominator is all 9,357 observations.

## 7. AI disclosure and submission status
ChatGPT assisted with documentation, code adaptation, validation, interpretation and recommendations. Student must review and understand all work and confirm the disclosure reflects actual usage. No GitHub repository was created. Outstanding: original source/licence, confirmation that Assignment 1 used a different dataset, actual MongoDB outputs and LMS submission. Faculty webpage could not be retrieved during this preparation; checklist follows previously discussed requirements.

## Run instructions
1. Import dataset/EnergyMonitoring_Practice.csv into energy_monitoring_db.energy_raw using Compass.
2. From project root run `mongosh "<your connection URI>" --file queries/03_clean_data.js`, then scripts 04, 05 and 06 separately (MongoDB 7.2+). Do not commit credentials. Redirect stdout to verification/mongo_04.txt etc.
3. Run `python -m pip install -r requirements.txt`, `python verification/validate.py`, and `python verification/verify_practice.py`.
4. Compare actual MongoDB output against practice_results.txt and record discrepancies.
