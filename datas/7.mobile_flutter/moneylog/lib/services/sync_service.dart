import 'package:moneylog/models/transaction.dart';
import 'package:moneylog/services/api_service.dart';
import 'package:moneylog/services/database_service.dart';

class SyncService {
  final DatabaseService _databaseService;
  final ApiService _apiService;

  SyncService(this._databaseService, this._apiService);

  Future<void> syncData() async {
    print('SyncService: 동기화 시작...');
    try {
      // 1. 로컬에서 서버로 데이터 업로드 (isSynced = false 인 데이터)
      final unsyncedTransactions = await _databaseService.getUnsyncedTransactions();
      if (unsyncedTransactions.isNotEmpty) {
        print('SyncService: 동기화되지 않은 ${unsyncedTransactions.length}개 트랜잭션 업로드 시작');
        await _apiService.syncTransactionsToApi(unsyncedTransactions);
        for (var tx in unsyncedTransactions) {
          await _databaseService.markTransactionAsSynced(tx.id!); // 업로드 후 isSynced = true로 업데이트
        }
        print('SyncService: 동기화되지 않은 트랜잭션 업로드 완료');
      }

      // 2. 서버에서 로컬로 데이터 다운로드
      print('SyncService: 서버에서 최신 데이터 다운로드 시작');
      final apiTransactions = await _apiService.fetchTransactionsFromApi();
      for (var apiTx in apiTransactions) {
        final existingTx = await _databaseService.getTransactionById(apiTx.id!); // ID로 기존 데이터 확인
        if (existingTx == null) {
          await _databaseService.insertTransaction(apiTx); // 로컬에 없으면 삽입
        } else {
          // 간단한 업데이트 로직 (충돌 해결 X, 최신 데이터 덮어쓰기)
          await _databaseService.updateTransaction(apiTx);
        }
      }
      print('SyncService: 서버 데이터 다운로드 및 로컬 업데이트 완료');

      print('SyncService: 동기화 완료!');
    } catch (e) {
      print('SyncService: 동기화 중 오류 발생: $e');
      // 실제 앱에서는 사용자에게 알리거나, 재시도 로직 구현 필요
    }
  }
}
