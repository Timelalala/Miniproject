const fs = require('fs');
const path = require('path');
const { parse } = require('csv-parse/sync');
const xlsx = require('xlsx');
const { getDb } = require('./db');

function pick(row, keys) {
  for (const key of keys) {
    if (Object.prototype.hasOwnProperty.call(row, key) && row[key] !== undefined) {
      return row[key];
    }
  }
  return null;
}

function toNum(v) {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function parseEmbeddedObjNumber(value) {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value === 'number') return value;
  const text = String(value);
  const m = text.match(/total['\"]?\s*:\s*([0-9.\-]+)/i);
  if (m) return toNum(m[1]);
  return toNum(text);
}

function readBehaviorRows(filePath) {
  const buffer = fs.readFileSync(filePath);
  const isXlsx = buffer.length > 2 && buffer[0] === 0x50 && buffer[1] === 0x4b;

  if (isXlsx) {
    const wb = xlsx.read(buffer, { type: 'buffer' });
    const sheet = wb.Sheets[wb.SheetNames[0]];
    const rows = xlsx.utils.sheet_to_json(sheet, { header: 1, raw: true });
    return rows.slice(1).filter((r) => r.length >= 7);
  }

  const text = buffer.toString('utf8');
  const rows = parse(text, {
    skip_empty_lines: true,
    from_line: 2,
    relax_column_count: true,
  });
  return rows.filter((r) => r.length >= 7);
}

async function rebuildDailySummary(db) {
  await db.exec('DELETE FROM daily_summary');
  await db.exec(`
    INSERT INTO daily_summary(date, accident_count, avg_age, male_count, female_count)
    SELECT
      dead_date as date,
      COUNT(*) as accident_count,
      AVG(age) as avg_age,
      SUM(CASE WHEN sex IN ('ชาย', 'Male', 'male', 'M') THEN 1 ELSE 0 END) as male_count,
      SUM(CASE WHEN sex IN ('หญิง', 'Female', 'female', 'F') THEN 1 ELSE 0 END) as female_count
    FROM accidents
    WHERE dead_date IS NOT NULL AND dead_date <> ''
    GROUP BY dead_date
  `);
}

async function loadAllData(options = {}) {
  const db = await getDb();

  const accidentPath = options.accidentPath || process.env.ACCIDENT_DATA_PATH || 'C:/Users/Time/Desktop/accident_data.csv';
  const weatherPath = options.weatherPath || process.env.WEATHER_DATA_PATH || 'C:/Users/Time/Desktop/clean_weather_hourly.csv';
  const behaviorPath = options.behaviorPath || process.env.BEHAVIOR_DATA_PATH || 'C:/Users/Time/Desktop/behavior_data.xlsx';

  const accidentCsv = fs.readFileSync(path.resolve(accidentPath), 'utf8');
  const weatherCsv = fs.readFileSync(path.resolve(weatherPath), 'utf8');

  const accidentRows = parse(accidentCsv, { columns: true, skip_empty_lines: true, relax_quotes: true });
  const weatherRows = parse(weatherCsv, { columns: true, skip_empty_lines: true, relax_quotes: true });
  const behaviorRows = readBehaviorRows(path.resolve(behaviorPath));

  await db.exec('BEGIN TRANSACTION');
  try {
    await db.exec('DELETE FROM accidents');
    await db.exec('DELETE FROM weather_hourly');
    await db.exec('DELETE FROM behavior');

    const accStmt = await db.prepare(`
      INSERT INTO accidents (
        dead_conso_id, dead_date, dead_year, age, sex, district, province, vehicle, ncause, lat, lon
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const row of accidentRows) {
      await accStmt.run(
        pick(row, ['Dead Conso Id', 'dead_conso_id']),
        pick(row, ['Dead Date', 'dead_date']),
        toNum(pick(row, ['DEAD_YEAR', 'dead_year'])),
        toNum(pick(row, ['Age', 'age'])),
        pick(row, ['Sex', 'sex']),
        pick(row, ['District', 'district']),
        pick(row, ['Province', 'province', 'จ.ที่เสียชีวิต']),
        pick(row, ['Vehicle Merge Final', 'vehicle']),
        pick(row, ['Ncause', 'ncause']),
        toNum(pick(row, ['Acc La', 'lat'])),
        toNum(pick(row, ['Acclong', 'lon']))
      );
    }
    await accStmt.finalize();

    const wStmt = await db.prepare(`
      INSERT INTO weather_hourly (date_time, temp_c, rain_total, cloud_total, wind_speed, wind_kmh)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    for (const row of weatherRows) {
      await wStmt.run(
        pick(row, ['date', 'date_time']),
        toNum(pick(row, ['temp_C', 'temp_c'])),
        parseEmbeddedObjNumber(pick(row, ['rain_mm', 'rain_total'])),
        parseEmbeddedObjNumber(pick(row, ['cloud_cover', 'cloud_total'])),
        toNum(pick(row, ['wind_speed'])),
        toNum(pick(row, ['wind_kmh']))
      );
    }
    await wStmt.finalize();

    const bStmt = await db.prepare(`
      INSERT INTO behavior (year_be, region, behavior_name, sex, behavior_count, survey_total, percent_value)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    for (const row of behaviorRows) {
      await bStmt.run(
        toNum(row[0]),
        row[1] ?? null,
        row[2] ?? null,
        row[3] ?? null,
        toNum(row[4]),
        toNum(row[5]),
        toNum(row[6])
      );
    }
    await bStmt.finalize();

    await rebuildDailySummary(db);
    await db.exec('COMMIT');
  } catch (err) {
    await db.exec('ROLLBACK');
    throw err;
  }

  const [accidents, weather, behavior, daily] = await Promise.all([
    db.get('SELECT COUNT(*) AS count FROM accidents'),
    db.get('SELECT COUNT(*) AS count FROM weather_hourly'),
    db.get('SELECT COUNT(*) AS count FROM behavior'),
    db.get('SELECT COUNT(*) AS count FROM daily_summary'),
  ]);

  return {
    accidents: accidents.count,
    weather: weather.count,
    behavior: behavior.count,
    dailySummary: daily.count,
  };
}

module.exports = { loadAllData };
