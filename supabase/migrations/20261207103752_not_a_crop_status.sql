-- The photo check can now say a photo is not of a crop leaf at all (a car, a room, a face).
alter table public.field_samples drop constraint if exists field_samples_app_status_check;
alter table public.field_samples add constraint field_samples_app_status_check
  check (app_status in ('disease', 'healthy', 'unsure', 'not_this_crop', 'not_detected', 'not_a_crop'));
