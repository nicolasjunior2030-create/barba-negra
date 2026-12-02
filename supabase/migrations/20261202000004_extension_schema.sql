-- Move a extensão btree_gist para o schema "extensions" (recomendação do Supabase).
create schema if not exists extensions;
alter extension btree_gist set schema extensions;
