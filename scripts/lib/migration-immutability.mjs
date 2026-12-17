export const VERIFIED_MIGRATION_RENAME = Object.freeze({
  from: "supabase/migrations/20261217010000_creator_owned_content_lifecycle_reads.sql",
  to: "supabase/migrations/20261217004859_creator_owned_content_lifecycle_reads.sql",
  blobSha: "1643ecec688159813a578c1eb06d6b9c2b68155b",
});

export function parseMigrationDiffLine(line) {
  const fields = line.split("\\t");
  const [status, ...paths] = fields;
  if (!status || paths.length === 0) return null;
  return { status, paths };
}

export function isPermittedMigrationChange(change) {
  return change?.status === "R100"
    && change.paths.length === 2
    && change.paths[0] === VERIFIED_MIGRATION_RENAME.from
    && change.paths[1] === VERIFIED_MIGRATION_RENAME.to;
}
