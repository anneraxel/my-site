-- =====================================================================
--  0002: give the server's secret key access to the website tables.
--
--  Newer Supabase projects do not grant the secret key ("service_role")
--  access to tables created in the SQL Editor. The website uses that key
--  ONLY on the server: to invite or remove admin accounts and to load the
--  starting content. Visitors and logged-in staff never use it, so the
--  Row Level Security rules in 0001 still protect everything they do.
--
--  Safe to run more than once.
-- =====================================================================

grant usage on schema public to service_role;
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

-- Tables, sequences and functions added by later setup files get the same access.
alter default privileges in schema public grant select, insert, update, delete on tables to service_role;
alter default privileges in schema public grant usage, select on sequences to service_role;
alter default privileges in schema public grant execute on functions to service_role;
