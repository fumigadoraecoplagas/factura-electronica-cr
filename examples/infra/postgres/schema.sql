-- Esquema de ejemplo para quien no use Firebase: PostgreSQL 14+.
-- Mismas ideas que la versión de Firestore: consecutivo y comprobante en la misma transacción,
-- idempotencia por id del cliente, máquina de estados y evidencia inmutable.

create table emisor (
  id                    text primary key,          -- cédula del emisor
  datos                 jsonb not null,            -- nombre, ubicación, correo, actividad, proveedorSistemas
  creado                timestamptz not null default now()
);

-- Un contador por emisor, ambiente, tipo de documento, sucursal y terminal.
create table consecutivo (
  emisor_id   text not null references emisor(id),
  ambiente    text not null check (ambiente in ('sandbox', 'produccion')),
  tipo        char(2) not null,                  -- 01 FE, 02 ND, 03 NC, 04 TE, 08 FEC, 09 FEE, 10 REP
  sucursal    char(3) not null,
  terminal    char(5) not null,
  ultimo      bigint not null default 0 check (ultimo between 0 and 9999999999),
  primary key (emisor_id, ambiente, tipo, sucursal, terminal)
);

create type estado_comprobante as enum
  ('preparado', 'enviando', 'recibido', 'procesando', 'aceptado', 'rechazado', 'error');

create table comprobante (
  clave            char(50) primary key,
  emisor_id        text not null references emisor(id),
  ambiente         text not null,
  consecutivo      char(20) not null,
  idempotencia     text not null,
  estado           estado_comprobante not null default 'preparado',
  total            numeric(18,5) not null,
  datos            jsonb not null,                 -- el objeto que se convirtió en XML
  xml_sin_firmar   text not null,
  xml_firmado      text,                           -- o una ruta a almacenamiento de objetos
  xml_respuesta    text,                           -- MensajeHacienda firmado, evidencia del resultado
  motivo_rechazo   text,
  creado           timestamptz not null default now(),
  enviado          timestamptz,
  actualizado      timestamptz not null default now(),
  unique (emisor_id, ambiente, consecutivo),
  unique (emisor_id, idempotencia)
);
create index comprobante_pendientes on comprobante (estado, creado)
  where estado in ('enviando', 'recibido', 'procesando');

-- Asignación del consecutivo: el UPDATE ... RETURNING toma un candado de fila,
-- así dos procesos simultáneos nunca reciben el mismo número.
--
--   begin;
--   insert into consecutivo (emisor_id, ambiente, tipo, sucursal, terminal)
--     values ($1, $2, $3, $4, $5) on conflict do nothing;
--   update consecutivo set ultimo = ultimo + 1
--     where (emisor_id, ambiente, tipo, sucursal, terminal) = ($1, $2, $3, $4, $5)
--     returning ultimo;
--   -- armar clave y XML con ese número (en la aplicación)
--   insert into comprobante (...) values (...);
--   commit;
--
-- Si el armado falla, el rollback devuelve el número: no quedan huecos.

-- Candado para enviar una sola vez (equivale al estado "enviando" de Firestore):
--
--   update comprobante set estado = 'enviando', enviado = now(), actualizado = now()
--     where clave = $1 and estado = 'preparado'
--     returning xml_sin_firmar, datos;
--
-- Si no devuelve fila, otro proceso ya lo tomó.

-- Los comprobantes no se borran ni se editan después de enviados: para corregir se emite NC o ND.
create or replace function comprobante_inmutable() returns trigger language plpgsql as $$
begin
  if old.estado not in ('preparado') and (new.datos is distinct from old.datos or new.xml_firmado is distinct from old.xml_firmado and old.xml_firmado is not null) then
    raise exception 'comprobante % ya enviado: emitir nota de crédito o débito', old.clave;
  end if;
  new.actualizado := now();
  return new;
end $$;
create trigger comprobante_inmutable before update on comprobante
  for each row execute function comprobante_inmutable();
create rule comprobante_sin_borrar as on delete to comprobante do instead nothing;
