import React, { useState } from 'react';
import { View, Text, StyleSheet, PanResponder, Animated, TouchableOpacity } from 'react-native';
import AppStyles from '../styles/AppStyles';

const TodoItem = ({ todo, onToggleComplete, onDelete }) => {
  const [pan] = useState(new Animated.ValueXY());
  const [showDelete, setShowDelete] = useState(false);

  const panResponder = useState(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderMove: (evt, gestureState) => {
        if (gestureState.dx < 0) { // Only allow swiping left
          pan.setValue({ x: gestureState.dx, y: 0 });
          if (gestureState.dx < -50 && !showDelete) {
            setShowDelete(true);
          } else if (gestureState.dx > -50 && showDelete) {
            setShowDelete(false);
          }
        }
      },
      onPanResponderRelease: (evt, gestureState) => {
        if (gestureState.dx < -100) {
          Animated.spring(
            pan,
            { toValue: { x: -100, y: 0 }, useNativeDriver: false }
          ).start();
          setShowDelete(true);
        } else {
          Animated.spring(
            pan,
            { toValue: { x: 0, y: 0 }, useNativeDriver: false }
          ).start(() => setShowDelete(false));
        }
      },
    })
  )[0];

  return (
    <View style={styles.container}>
      <Animated.View
        style={[styles.todoItem, { transform: pan.getTranslateTransform() }]}
        {...panResponder.panHandlers}
      >
        <TouchableOpacity
          style={styles.checkbox}
          onPress={() => onToggleComplete(todo.id)}
        >
          <Text style={todo.completed ? styles.checked : styles.unchecked}>
            {todo.completed ? '✔' : ''}
          </Text>
        </TouchableOpacity>
        <Text style={[styles.title, todo.completed && styles.completedTitle]}>
          {todo.title}
        </Text>
      </Animated.View>
      {showDelete && (
        <TouchableOpacity style={styles.deleteButton} onPress={() => onDelete(todo.id)}>
          <Text style={styles.deleteButtonText}>삭제</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    overflow: 'hidden',
  },
  todoItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    paddingHorizontal: 20,
    backgroundColor: '#fff',
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: AppStyles.color.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  checked: {
    color: AppStyles.color.primary,
    fontSize: 16,
  },
  unchecked: {
    color: '#ccc',
  },
  title: {
    fontSize: 18,
    color: AppStyles.color.text,
    flex: 1,
  },
  completedTitle: {
    textDecorationLine: 'line-through',
    color: AppStyles.color.lightText,
  },
  deleteButton: {
    backgroundColor: 'red',
    justifyContent: 'center',
    alignItems: 'center',
    width: 100,
    height: '100%',
    position: 'absolute',
    right: 0,
  },
  deleteButtonText: {
    color: '#fff',
    fontWeight: 'bold',
  },
});

export default TodoItem;
