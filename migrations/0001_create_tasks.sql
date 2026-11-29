CREATE TABLE IF NOT EXISTS tasks (
 id TEXT PRIMARY KEY,
 title TEXT NOT NULL,
 category TEXT NOT NULL CHECK(category IN ('build','content','leads','revenue','approvals')),
 status TEXT NOT NULL,
 created TEXT NOT NULL,
 updated TEXT NOT NULL,
 owner TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_tasks_created ON tasks(created DESC);
