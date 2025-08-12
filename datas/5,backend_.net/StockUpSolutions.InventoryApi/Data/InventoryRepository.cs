using StockUpSolutions.InventoryApi.Models;
using System.Linq;
using System.Data.Entity;

namespace StockUpSolutions.InventoryApi.Data
{
    public class InventoryRepository : IInventoryRepository
    {
        private readonly StockUpDbContext _context;

        public InventoryRepository(StockUpDbContext context)
        {
            _context = context;
        }

        public Inventory GetStockByProductId(int productId)
        {
            // 의도적으로 인덱스 없이 느린 쿼리를 유발할 수 있도록 FirstOrDefault 사용
            // 실제 환경에서는 ProductId에 인덱스가 있다면 성능이 개선될 수 있음
            return _context.Inventories.FirstOrDefault(i => i.ProductId == productId);
        }

        public void UpdateStock(Inventory inventory)
        {
            // 동시성 제어 없이 단순히 업데이트만 수행하여 Race Condition 유발 가능
            _context.Entry(inventory).State = EntityState.Modified;
        }

        public void SaveChanges()
        {
            _context.SaveChanges();
        }
    }
}