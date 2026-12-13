Python checks: 9,357 rows before and after; zero duplicate rows, duplicate timestamps, invalid timestamps, non-hourly intervals, date/time mismatches, negative values in selected power/current/voltage fields and out-of-range humidity values (see validation.json). Missing readings are retained as null rather than zero; no imputation or deletion is performed. Numeric and date conversion is implemented in MongoDB script 03. Raw meter units are unknown. Voltage outside 218.5–241.5 V is flagged for review, not deleted.

See validation.json and data_dictionary.csv for counts.
