-- ============================================================
-- InterviewNinja — Seed Data (sessions + questions)
-- Run AFTER schema.sql.
--
-- interview_sessions.recruiter_id is NOT NULL and references users(id).
-- You cannot seed sessions without at least one row in public.users
-- (sign in once so the app creates your profile, or insert users via your
-- backend’s supported flow). There is no valid “null recruiter” seed.
--
-- recruiter_id: set v_recruiter to your UUID, or leave NULL to use the
-- first user (by id). Cast users.id to uuid so COALESCE uuid/text mismatches
-- are avoided (InsForge may use text for ids).
--
-- UUID literals: single quotes + ::uuid — e.g. 'xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx'::uuid
-- ============================================================

DO $seed$
DECLARE
  -- Pin your account (optional):
  -- v_recruiter uuid := '12abab59-c699-45d1-8e59-8c0f1ad03d02'::uuid;
  v_recruiter uuid := NULL;
  v_id uuid;
BEGIN
  IF v_recruiter IS NOT NULL THEN
    v_id := v_recruiter;
  ELSE
    -- ::uuid works whether users.id is uuid or text
    SELECT id::uuid INTO v_id FROM users ORDER BY id::text LIMIT 1;
  END IF;

  IF v_id IS NULL THEN
    RAISE EXCEPTION
      'public.users is empty. Sign in once (or create a users row), then re-run. '
      'Or run seed-questions-only.sql only if sessions already exist.';
  END IF;

  UPDATE users SET role = 'recruiter' WHERE id::text = v_id::text;

  INSERT INTO interview_sessions (id, recruiter_id, title, description, is_active)
  VALUES
    (
      'aaaaaaaa-0000-0000-0000-000000000001',
      v_id,
      'Frontend Engineering',
      'Core JavaScript, React patterns, and algorithmic thinking.',
      TRUE
    ),
    (
      'aaaaaaaa-0000-0000-0000-000000000002',
      v_id,
      'Data Structures & Algorithms',
      'Classic DSA questions covering arrays, trees, graphs, and dynamic programming.',
      TRUE
    ),
    (
      'aaaaaaaa-0000-0000-0000-000000000003',
      v_id,
      'Backend Systems',
      'API design, database queries, and system-level thinking.',
      TRUE
    )
  ON CONFLICT (id) DO NOTHING;
END
$seed$;

-- 3. Questions for Frontend Engineering
INSERT INTO questions (session_id, prompt, difficulty, expected_concepts, order_index)
VALUES
  (
    'aaaaaaaa-0000-0000-0000-000000000001',
    'Implement a debounce function in JavaScript. It should take a function and a delay (in ms) and return a new function that only calls the original after the delay has passed since the last invocation.',
    'medium',
    ARRAY['closures', 'setTimeout', 'higher-order functions'],
    0
  ),
  (
    'aaaaaaaa-0000-0000-0000-000000000001',
    'Write a function that deep-clones a JavaScript object. It should handle nested objects, arrays, null values, and primitive types. Do not use JSON.parse/JSON.stringify.',
    'medium',
    ARRAY['recursion', 'type checking', 'object traversal'],
    1
  ),
  (
    'aaaaaaaa-0000-0000-0000-000000000001',
    'Implement a simple event emitter class in JavaScript with on(event, listener), off(event, listener), and emit(event, ...args) methods.',
    'hard',
    ARRAY['classes', 'pub/sub pattern', 'Map/object storage'],
    2
  );

-- 4. Questions for DSA
INSERT INTO questions (session_id, prompt, difficulty, expected_concepts, order_index)
VALUES
  (
    'aaaaaaaa-0000-0000-0000-000000000002',
    'Given an array of integers and a target sum, return the indices of the two numbers that add up to the target. Each input has exactly one solution and you may not use the same element twice.',
    'easy',
    ARRAY['hash map', 'two-pass', 'O(n) time'],
    0
  ),
  (
    'aaaaaaaa-0000-0000-0000-000000000002',
    'Given the root of a binary tree, return the maximum depth (number of nodes along the longest path from root to a leaf node).',
    'easy',
    ARRAY['DFS', 'recursion', 'BFS'],
    1
  ),
  (
    'aaaaaaaa-0000-0000-0000-000000000002',
    'Given a string s, find the length of the longest substring without repeating characters.',
    'medium',
    ARRAY['sliding window', 'hash set', 'two pointers'],
    2
  ),
  (
    'aaaaaaaa-0000-0000-0000-000000000002',
    'Given an integer array nums, return all the triplets [nums[i], nums[j], nums[k]] such that i != j, i != k, j != k and nums[i] + nums[j] + nums[k] == 0. The solution set must not contain duplicate triplets.',
    'hard',
    ARRAY['sorting', 'two pointers', 'deduplication'],
    3
  );

-- 5. Questions for Backend Systems
INSERT INTO questions (session_id, prompt, difficulty, expected_concepts, order_index)
VALUES
  (
    'aaaaaaaa-0000-0000-0000-000000000003',
    'Write a function that takes a flat array of objects with {id, parentId, name} and builds a nested tree structure. The root nodes have parentId = null.',
    'medium',
    ARRAY['recursion', 'Map', 'tree building'],
    0
  ),
  (
    'aaaaaaaa-0000-0000-0000-000000000003',
    'Implement a simple LRU (Least Recently Used) cache class with get(key) and put(key, value) methods. Both operations should run in O(1) time.',
    'hard',
    ARRAY['doubly linked list', 'hash map', 'O(1) operations'],
    1
  ),
  (
    'aaaaaaaa-0000-0000-0000-000000000003',
    'Write a rate limiter function that allows at most N requests per time window (in milliseconds). It should return true if the request is allowed, false if rate-limited.',
    'medium',
    ARRAY['sliding window', 'queue', 'timestamps'],
    2
  );
