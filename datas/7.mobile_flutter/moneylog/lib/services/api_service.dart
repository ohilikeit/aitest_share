import 'dart:convert';
import 'package:moneylog/models/transaction.dart';

class ApiService {
  // 더미 데이터베이스 역할을 할 리스트
  static final List<Map<String, dynamic>> _dummyTransactions = [
    {
      'id': '1',
      'title': '점심 식사',
      'amount': 10000.0,
      'type': 'expense',
      'category': '식비',
      'date': DateTime.now().subtract(Duration(days: 5)).toIso8601String(),
      'description': '회사 근처 식당에서 점심',
    },
    {
      'id': '2',
      'title': '월급',
      'amount': 3000000.0,
      'type': 'income',
      'category': '급여',
      'date': DateTime.now().subtract(Duration(days: 3)).toIso8601String(),
      'description': '정기 월급 입금',
    },
    {
      'id': '3',
      'title': '커피',
      'amount': 4500.0,
      'type': 'expense',
      'category': '카페',
      'date': DateTime.now().subtract(Duration(days: 1)).toIso8601String(),
      'description': '테이크아웃 커피',
    },
    {
      'id': '4',
      'title': '교통비',
      'amount': 1250.0,
      'type': 'expense',
      'category': '교통',
      'date': DateTime.now().toIso8601String(),
      'description': '버스 요금',
    },
  ];

  /// 서버로부터 거래 내역을 가져오는 더미 메서드
  /// 실제 네트워크 요청 없이 Future.delayed로 지연을 시뮬레이션합니다.
  Future<List<Transaction>> fetchTransactionsFromApi() async {
    await Future.delayed(Duration(seconds: 2)); // 네트워크 지연 시뮬레이션

    // 더미 데이터를 Transaction 객체로 변환하여 반환
    return _dummyTransactions.map((data) => Transaction.fromJson(data)).toList();
  }

  /// 로컬 거래 내역을 서버에 동기화하는 더미 메서드
  /// 실제 네트워크 요청 없이 Future.delayed로 지연을 시뮬레이션합니다.
  Future<bool> syncTransactionsToApi(List<Transaction> transactions) async {
    await Future.delayed(Duration(seconds: 3)); // 네트워크 지연 시뮬레이션

    // 여기서는 단순히 성공을 반환하지만, 실제로는 서버 응답에 따라 처리
    print('Syncing ${transactions.length} transactions to API...');
    for (var transaction in transactions) {
      print('  - ${transaction.title}: ${transaction.amount}');
    }

    // 동기화 실패를 시뮬레이션할 수도 있음 (예: 20% 확률로 실패)
    // if (DateTime.now().millisecond % 5 < 1) {
    //   print('API Sync Failed!');
    //   return false;
    // }

    print('API Sync Successful!');
    return true;
  }
}
