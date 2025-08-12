import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/transaction_provider.dart';
import '../models/transaction.dart';

class HomeScreen extends StatefulWidget {
  @override
  _HomeScreenState createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  @override
  void initState() {
    super.initState();
    // 초기 데이터 로딩
    WidgetsBinding.instance.addPostFrameCallback((_) {
      Provider.of<TransactionProvider>(context, listen: false).fetchTransactions();
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text('머니로그'),
        actions: [
          IconButton(
            icon: Icon(Icons.add),
            onPressed: () {
              Navigator.of(context).pushNamed('/add_transaction');
            },
          ),
          IconButton(
            icon: Icon(Icons.refresh),
            onPressed: () {
              Provider.of<TransactionProvider>(context, listen: false).fetchTransactions();
            },
          ),
        ],
      ),
      body: Consumer<TransactionProvider>(
        builder: (context, transactionProvider, child) {
          if (transactionProvider.isLoading) {
            return Center(child: CircularProgressIndicator());
          }

          if (transactionProvider.transactions.isEmpty) {
            return Center(child: Text('거래 내역이 없습니다.'));
          }

          return SingleChildScrollView(
            child: Column(
              children: transactionProvider.transactions.map((transaction) {
                return Card(
                  margin: EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                  child: ListTile(
                    title: Text(transaction.description),
                    subtitle: Text('${transaction.category} - ${transaction.date.toLocal().toString().split(' ')[0]}'),
                    trailing: Text('${transaction.amount.toStringAsFixed(0)}원',
                        style: TextStyle(
                            color: transaction.type == 'income' ? Colors.blue : Colors.red,
                            fontWeight: FontWeight.bold)),
                    onTap: () {
                      Navigator.of(context).pushNamed('/add_transaction', arguments: transaction);
                    },
                  ),
                );
              }).toList(),
            ),
          );
        },
      ),
    );
  }
}
