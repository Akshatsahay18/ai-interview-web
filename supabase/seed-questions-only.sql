-- ============================================================
-- InterviewNinja — Questions only (no users / sessions)
--
-- Use this when the three fixed interview_sessions rows already exist
-- (same ids as seed.sql). It does NOT insert interview_sessions.
--
-- If you have no sessions yet, you still need at least one user row and
-- must run the DO block in seed.sql (or create sessions in the app).
-- ============================================================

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
