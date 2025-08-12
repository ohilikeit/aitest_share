import 'package:flutter/foundation.dart';

class Transaction {
  final int? id;
  final String title;
  final double amount;
  final DateTime date;
  final String type; // 'income' or 'expense'
  final int categoryId;

  Transaction({
    this.id,
    required this.title,
    required this.amount,
    required this.date,
    required this.type,
    required this.categoryId,
  });

  Map<String, dynamic> toMap() {
    return {
      'id': id,
      'title': title,
      'amount': amount,
      'date': date.toIso8601String(),
      'type': type,
      'categoryId': categoryId,
    };
  }

  static Transaction fromMap(Map<String, dynamic> map) {
    return Transaction(
      id: map['id'],
      title: map['title'],
      amount: map['amount'],
      date: DateTime.parse(map['date']),
      type: map['type'],
      categoryId: map['categoryId'],
    );
  }
}