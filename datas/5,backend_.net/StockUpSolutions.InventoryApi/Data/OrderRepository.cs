using StockUpSolutions.InventoryApi.Models;
using System.Data.Entity;

namespace StockUpSolutions.InventoryApi.Data
{
    public class OrderRepository : IOrderRepository
    {
        private readonly StockUpDbContext _context;

        public OrderRepository(StockUpDbContext context)
        {
            _context = context;
        }

        public void AddOrder(Order order)
        {
            _context.Orders.Add(order);
        }

        public void SaveChanges()
        {
            _context.SaveChanges();
        }
    }
}