const todos = [];

for (let i = 1; i <= 150; i++) {
  todos.push({
    id: String(i),
    title: `할일 ${i}: ${i % 3 === 0 ? '중요한 작업' : '일반 작업'}`,
    completed: i % 5 === 0,
  });
}

export default todos;
