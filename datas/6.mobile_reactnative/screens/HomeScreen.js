import React, { useState } from 'react';
import { View, Text, FlatList, StyleSheet } from 'react-native';
import TodoItem from '../components/TodoItem';
import initialTodos from '../data/todos';
import AppStyles from '../styles/AppStyles';

const HomeScreen = () => {
  const [todos, setTodos] = useState(initialTodos);

  const handleToggleComplete = (id) => {
    setTodos((prevTodos) =>
      prevTodos.map((todo) =>
        todo.id === id ? { ...todo, completed: !todo.completed } : todo
      )
    );
  };

  const handleDelete = (id) => {
    setTodos((prevTodos) => prevTodos.filter((todo) => todo.id !== id));
  };

  const renderItem = ({ item }) => (
    <TodoItem
      todo={item}
      onToggleComplete={handleToggleComplete}
      onDelete={handleDelete}
    />
  );

  return (
    <View style={styles.container}>
      <Text style={styles.header}>내 할일 목록</Text>
      <FlatList
        data={todos}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: AppStyles.color.background,
    paddingTop: 50,
  },
  header: {
    fontSize: 28,
    fontWeight: 'bold',
    color: AppStyles.color.text,
    textAlign: 'center',
    marginBottom: 20,
  },
});

export default HomeScreen;
