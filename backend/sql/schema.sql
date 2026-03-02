CREATE TABLE IF NOT EXISTS accidents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  dead_conso_id TEXT,
  dead_date TEXT,
  dead_year INTEGER,
  age REAL,
  sex TEXT,
  district TEXT,
  province TEXT,
  vehicle TEXT,
  ncause TEXT,
  lat REAL,
  lon REAL
);

CREATE TABLE IF NOT EXISTS weather_hourly (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date_time TEXT,
  temp_c REAL,
  rain_total REAL,
  cloud_total REAL,
  wind_speed REAL,
  wind_kmh REAL
);

CREATE TABLE IF NOT EXISTS behavior (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  year_be INTEGER,
  region TEXT,
  behavior_name TEXT,
  sex TEXT,
  behavior_count REAL,
  survey_total REAL,
  percent_value REAL
);

CREATE TABLE IF NOT EXISTS daily_summary (
  date TEXT PRIMARY KEY,
  accident_count INTEGER,
  avg_age REAL,
  male_count INTEGER,
  female_count INTEGER
);

CREATE TABLE IF NOT EXISTS model_runs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  trained_at TEXT,
  sample_count INTEGER,
  bias REAL,
  weights_json TEXT,
  metrics_json TEXT
);
