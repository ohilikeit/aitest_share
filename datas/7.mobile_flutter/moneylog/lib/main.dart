import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:moneylog/providers/transaction_provider.dart';
import 'package:moneylog/screens/home_screen.dart';
import 'package:moneylog/screens/add_transaction_screen.dart';
import 'package:moneylog/services/database_service.dart';
import 'package:moneylog/services/api_service.dart';
import 'package:moneylog/services/sync_service.dart';
import 'package:moneylog/models/transaction.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();

  final databaseService = DatabaseService();
  await databaseService.initDatabase();

  final apiService = ApiService();
  final syncService = SyncService(databaseService, apiService);

  // 앱 시작 시 동기화 호출 (동시성 제어 없음)
  syncService.syncData();

  runApp(MyApp(
    databaseService: databaseService,
    apiService: apiService,
    syncService: syncService,
  ));
}

class MyApp extends StatelessWidget {
  final DatabaseService databaseService;
  final ApiService apiService;
  final SyncService syncService;

  MyApp({
    required this.databaseService,
    required this.apiService,
    required this.syncService,
  });

  @override
  Widget build(BuildContext context) {
    return MultiProvider(
      providers: [
        ChangeNotifierProvider(
          create: (_) => TransactionProvider(databaseService, apiService, syncService),
        ),
      ],
      child: MaterialApp(
        title: '머니로그',
        theme: ThemeData(
          primarySwatch: Colors.blue,
        ),
        initialRoute: '/',
        routes: {
          '/': (context) => HomeScreen(),
          '/add_transaction': (context) => AddTransactionScreen(
            transaction: ModalRoute.of(context)?.settings.arguments as Transaction?,
          ),
        },
      ),
    );
  }
}
