//! Integration tests for persistence layer.
//! Tests the SQL schema strings and migration guard logic.

mod helpers;
use ishinomura_lib::persistence::MIGRATION_001;

#[test]
fn migration_sql_contains_required_tables() {
    assert!(MIGRATION_001.contains("CREATE TABLE IF NOT EXISTS habits"),
        "habits table missing from migration");
    assert!(MIGRATION_001.contains("CREATE TABLE IF NOT EXISTS projects"),
        "projects table missing from migration");
    assert!(MIGRATION_001.contains("CREATE TABLE IF NOT EXISTS preferences"),
        "preferences table missing from migration");
    assert!(MIGRATION_001.contains("CREATE TABLE IF NOT EXISTS weekly_pacts"),
        "weekly_pacts table missing from migration");
    assert!(MIGRATION_001.contains("CREATE TABLE IF NOT EXISTS pomodoro_sessions"),
        "pomodoro_sessions table missing from migration");
}

#[test]
fn migration_sql_uses_if_not_exists() {
    // Ensures migration is idempotent (safe to run multiple times)
    let table_count = MIGRATION_001.matches("CREATE TABLE IF NOT EXISTS").count();
    assert!(table_count >= 4, "expected at least 4 idempotent table creations, got {}", table_count);
}

#[test]
fn migration_sql_has_primary_keys() {
    assert!(MIGRATION_001.contains("PRIMARY KEY"), "no PRIMARY KEY found in migration");
}

#[test]
fn make_history_helper_produces_correct_count() {
    let history = helpers::make_history(30, 1.0);
    assert_eq!(history.len(), 30);
}

#[test]
fn make_history_helper_stable_ratio_100_percent() {
    let history = helpers::make_history(5, 1.0);
    for entry in history.values() {
        for slot in &entry.slots {
            assert!(slot.objectives.iter().all(|o| o.status == "STABLE"),
                "all objectives should be STABLE at ratio 1.0");
        }
    }
}

#[test]
fn make_history_helper_stable_ratio_0_percent() {
    let history = helpers::make_history(5, 0.0);
    for entry in history.values() {
        for slot in &entry.slots {
            assert!(slot.objectives.iter().all(|o| o.status != "STABLE"),
                "no objectives should be STABLE at ratio 0.0");
        }
    }
}

#[test]
fn make_history_helper_keys_are_valid_dates() {
    use chrono::NaiveDate;
    let history = helpers::make_history(10, 0.5);
    for key in history.keys() {
        assert!(NaiveDate::parse_from_str(key, "%Y-%m-%d").is_ok(),
            "key {} is not a valid date", key);
    }
}
