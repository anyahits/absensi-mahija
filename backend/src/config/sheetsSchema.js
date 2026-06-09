/**
 * Single source of truth for sheet names and column order.
 * The header arrays double as the column mapping used by the
 * generic sheets service to convert rows <-> objects.
 */

export const SHEETS = {
  EMPLOYEES: 'Employees',
  OFFICES: 'Offices',
  ATTENDANCE: 'Attendance',
  SETTINGS: 'Settings',
  AUDIT_LOG: 'AuditLog',
};

export const HEADERS = {
  [SHEETS.EMPLOYEES]: [
    'employee_id',
    'name',
    'email',
    'phone',
    'password_hash',
    'role',
    'status',
    'office_id',
    'created_at',
    'updated_at',
  ],
  [SHEETS.OFFICES]: [
    'office_id',
    'office_name',
    'latitude',
    'longitude',
    'radius_meter',
    'timezone',
    'created_at',
    'updated_at',
  ],
  [SHEETS.ATTENDANCE]: [
    'attendance_id',
    'employee_id',
    'employee_name',
    'office_id',
    'local_date',
    'check_in_time',
    'check_in_latitude',
    'check_in_longitude',
    'check_in_distance_meter',
    'check_in_accuracy_meter',
    'check_out_time',
    'check_out_latitude',
    'check_out_longitude',
    'check_out_distance_meter',
    'check_out_accuracy_meter',
    'work_duration_minutes',
    'status',
    'notes',
    'created_at',
    'updated_at',
  ],
  [SHEETS.SETTINGS]: ['setting_key', 'setting_value', 'description', 'updated_at'],
  [SHEETS.AUDIT_LOG]: [
    'log_id',
    'actor_user_id',
    'actor_name',
    'action',
    'target_type',
    'target_id',
    'old_value',
    'new_value',
    'notes',
    'created_at',
  ],
};

// Roles
export const ROLES = {
  ADMIN: 'admin',
  EMPLOYEE: 'employee',
};

// Employee account status
export const EMPLOYEE_STATUS = {
  ACTIVE: 'active',
  INACTIVE: 'inactive',
};

// Attendance status labels (Indonesian, per spec)
export const ATTENDANCE_STATUS = {
  PRESENT: 'Hadir',
  LATE: 'Terlambat',
  NOT_CHECKED_OUT: 'Belum Check-out',
  EARLY_LEAVE: 'Pulang Cepat',
};

// Settings keys stored in the Settings sheet
export const SETTING_KEYS = {
  WORK_START: 'work_start',
  WORK_END: 'work_end',
  LATE_TOLERANCE_MINUTES: 'late_tolerance_minutes',
  MAX_GPS_ACCURACY_METER: 'max_gps_accuracy_meter',
  DEFAULT_TIMEZONE: 'default_timezone',
};
