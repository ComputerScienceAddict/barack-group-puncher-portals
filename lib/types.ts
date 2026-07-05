export type TimeEntryStatus = "open" | "closed" | "adjusted" | "voided";

export type TimeEntryExport = {
  time_entry_id: string;
  company_id: string;
  company_name: string;
  employee_number: string | null;
  worker_name: string;
  worker_email: string | null;
  department: string | null;
  job_title: string | null;
  work_site_name: string | null;
  status: TimeEntryStatus;
  clock_in_at: string;
  clock_out_at: string | null;
  total_minutes: number | null;
  total_hours: number | null;
  clock_in_latitude: number;
  clock_in_longitude: number;
  clock_in_accuracy_m: number | null;
  clock_in_geofence_verified: boolean | null;
  clock_in_map_url: string;
  clock_in_note: string | null;
  clock_out_latitude: number | null;
  clock_out_longitude: number | null;
  clock_out_accuracy_m: number | null;
  clock_out_geofence_verified: boolean | null;
  clock_out_map_url: string | null;
  clock_out_note: string | null;
};

export type WorkerCurrentStatus = {
  company_id: string;
  worker_member_id: string;
  user_id: string | null;
  worker_name: string;
  employee_number: string | null;
  open_time_entry_id: string | null;
  open_clock_in_at: string | null;
  open_clock_in_map_url: string | null;
  worker_status: "clocked_in" | "clocked_out";
};

export type WorkSite = {
  id: string;
  name: string;
  address: string | null;
  active: boolean;
};

export type TimeEntry = {
  id: string;
  status: TimeEntryStatus;
  clock_in_at: string;
  clock_in_map_url: string;
  clock_in_geofence_verified: boolean | null;
  clock_out_at: string | null;
  clock_out_map_url: string | null;
  clock_out_geofence_verified: boolean | null;
};
