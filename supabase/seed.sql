-- =====================================================================
-- Dados iniciais mínimos. NÃO contém informações inventadas da barbearia:
-- endereço, telefone, horários, serviços, preços e profissionais devem
-- ser preenchidos pelo administrador no painel (/admin).
-- =====================================================================

insert into public.settings (id) values (1) on conflict (id) do nothing;

-- Horários de funcionamento: todos fechados até o proprietário configurar.
insert into public.business_hours (weekday, is_open)
select w, false from generate_series(0, 6) w
on conflict (weekday) do nothing;

-- Galeria: imagens PROVISÓRIAS de demonstração (is_demo = true).
-- Substitua pelas fotos oficiais no painel e exclua estas.
insert into public.gallery_photos (title, category, image_url, before_image_url, is_demo, sort_order) values
  ('Demonstração — Degradê',        'Cortes', '/demo/corte-1.svg', null, true, 1),
  ('Demonstração — Social',         'Cortes', '/demo/corte-2.svg', null, true, 2),
  ('Demonstração — Barba desenhada','Barba',  '/demo/barba-1.svg', null, true, 3),
  ('Demonstração — Antes e depois', 'Antes e depois', '/demo/depois-1.svg', '/demo/antes-1.svg', true, 4),
  ('Demonstração — Ambiente',       'Ambiente', '/demo/ambiente-1.svg', null, true, 5),
  ('Demonstração — Acabamento',     'Barba',  '/demo/barba-2.svg', null, true, 6);
