-- ============================================================
-- 1. Criar tabela schools
-- ============================================================
CREATE TABLE "schools" (
    "id"         TEXT NOT NULL,
    "name"       TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "schools_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "schools_name_key" ON "schools"("name");

-- Inserir EEEP RITA AGUIAR BARBOSA
INSERT INTO "schools" ("id", "name", "created_at")
VALUES ('school_rita_aguiar_barbosa', 'EEEP RITA AGUIAR BARBOSA', NOW());

-- ============================================================
-- 2. Adicionar school_id em users (nullable – seleção no primeiro login)
-- ============================================================
ALTER TABLE "users" ADD COLUMN "school_id" TEXT;
ALTER TABLE "users"
    ADD CONSTRAINT "users_school_id_fkey"
    FOREIGN KEY ("school_id") REFERENCES "schools"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;

-- Associar usuário existente à escola
UPDATE "users" SET "school_id" = 'school_rita_aguiar_barbosa';

-- ============================================================
-- 3. Adicionar user_id em classes (obrigatório)
-- ============================================================
ALTER TABLE "classes" ADD COLUMN "user_id" TEXT;
ALTER TABLE "classes"
    ADD CONSTRAINT "classes_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "users"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

UPDATE "classes" SET "user_id" = (SELECT "id" FROM "users" LIMIT 1);
ALTER TABLE "classes" ALTER COLUMN "user_id" SET NOT NULL;

-- ============================================================
-- 4. Adicionar user_id em disciplines (obrigatório)
-- ============================================================
ALTER TABLE "disciplines" ADD COLUMN "user_id" TEXT;
ALTER TABLE "disciplines"
    ADD CONSTRAINT "disciplines_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "users"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

UPDATE "disciplines" SET "user_id" = (SELECT "id" FROM "users" LIMIT 1);
ALTER TABLE "disciplines" ALTER COLUMN "user_id" SET NOT NULL;

-- ============================================================
-- 5. Adicionar school_id em occurrence_types (nullable – null = global)
-- ============================================================
ALTER TABLE "occurrence_types" ADD COLUMN "school_id" TEXT;
ALTER TABLE "occurrence_types"
    ADD CONSTRAINT "occurrence_types_school_id_fkey"
    FOREIGN KEY ("school_id") REFERENCES "schools"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;

UPDATE "occurrence_types" SET "school_id" = 'school_rita_aguiar_barbosa';

-- ============================================================
-- 6. Adicionar school_id e registered_by_id em occurrences (obrigatórios)
-- ============================================================
ALTER TABLE "occurrences" ADD COLUMN "school_id" TEXT;
ALTER TABLE "occurrences" ADD COLUMN "registered_by_id" TEXT;

ALTER TABLE "occurrences"
    ADD CONSTRAINT "occurrences_school_id_fkey"
    FOREIGN KEY ("school_id") REFERENCES "schools"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "occurrences"
    ADD CONSTRAINT "occurrences_registered_by_id_fkey"
    FOREIGN KEY ("registered_by_id") REFERENCES "users"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

UPDATE "occurrences"
SET
    "school_id"        = 'school_rita_aguiar_barbosa',
    "registered_by_id" = (SELECT "id" FROM "users" LIMIT 1);

ALTER TABLE "occurrences" ALTER COLUMN "school_id"        SET NOT NULL;
ALTER TABLE "occurrences" ALTER COLUMN "registered_by_id" SET NOT NULL;
