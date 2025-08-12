
import 'package:flutter/material.dart';
import '../models/transaction.dart';
import '../services/database_service.dart';

class TransactionProvider with ChangeNotifier {
  List<Transaction> _transactions = [];
  final DatabaseService _databaseService = DatabaseService();

  List<Transaction> get transactions => _transactions;

  TransactionProvider() {
    _loadTransactions();
  }

  Future<void> _loadTransactions() async {
    _transactions = await _databaseService.getTransactions();
    notifyListeners();
  }

  Future<void> addTransaction(Transaction transaction) async {
    await _databaseService.insertTransaction(transaction);
    await _loadTransactions(); // Reload all transactions after adding
  }

  Future<void> updateTransaction(Transaction transaction) async {
    await _databaseService.updateTransaction(transaction);
    await _loadTransactions(); // Reload all transactions after updating
  }

  Future<void> deleteTransaction(int id) async {
    await _databaseService.deleteTransaction(id);
    await _loadTransactions(); // Reload all transactions after deleting
  }
}
