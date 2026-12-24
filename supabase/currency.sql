-- Update existing seeded menu prices to Indonesian Rupiah.
update public.menu_items
set price = case name
  when 'Signature Espresso' then 'Rp25.000'
  when 'Vanilla Cloud Latte' then 'Rp35.000'
  when 'Matcha Harmony' then 'Rp32.000'
  when 'Blueberry Muffin' then 'Rp20.000'
end
where name in (
  'Signature Espresso',
  'Vanilla Cloud Latte',
  'Matcha Harmony',
  'Blueberry Muffin'
);
