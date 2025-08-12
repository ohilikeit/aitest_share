using StockUpSolutions.InventoryApi.Data;
using StockUpSolutions.InventoryApi.Models;
using System;
using System.Transactions;

namespace StockUpSolutions.InventoryApi.Services
{
    public class InventoryService
    {
        private readonly IInventoryRepository _inventoryRepository;
        private readonly IOrderRepository _orderRepository;

        public InventoryService(IInventoryRepository inventoryRepository, IOrderRepository orderRepository)
        {
            _inventoryRepository = inventoryRepository;
            _orderRepository = orderRepository;
        }

        public StockQueryResponse GetStockDetails(int productId)
        {
            var inventory = _inventoryRepository.GetStockByProductId(productId);
            if (inventory == null)
            {
                return null;
            }
            return new StockQueryResponse
            {
                ProductId = inventory.ProductId,
                Quantity = inventory.Quantity,
                LastUpdated = inventory.LastUpdated
            };
        }

        public bool DeductStock(StockUpdateRequest request)
        {
            // Intentional problematic logic: No proper concurrency control (e.g., locking, optimistic concurrency)
            // This can lead to race conditions where multiple requests try to deduct stock simultaneously,
            // resulting in incorrect stock levels or negative stock.
            using (var scope = new TransactionScope())
            {
                var inventory = _inventoryRepository.GetStockByProductId(request.ProductId);

                // Simulate a delay to expose race conditions
                System.Threading.Thread.Sleep(100);

                if (inventory == null || inventory.Quantity < request.Quantity)
                {
                    return false;
                }

                inventory.Quantity -= request.Quantity;
                inventory.LastUpdated = DateTime.UtcNow;

                _inventoryRepository.UpdateStock(inventory);
                _inventoryRepository.SaveChanges();

                scope.Complete();
                return true;
            }
        }

            public bool CreateOrder(int productId, int quantity, int customerId)
            {
                // Deduct stock
                var stockUpdateRequest = new StockUpdateRequest { ProductId = productId, Quantity = quantity };
                bool stockDeducted = DeductStock(stockUpdateRequest);

                if (stockDeducted)
                {
                    // Save order information
                    var order = new Order
                    {
                        ProductId = productId,
                        Quantity = quantity,
                        CustomerId = customerId,
                        OrderDate = DateTime.Now
                    };
                    _orderRepository.AddOrder(order);
                    _orderRepository.SaveChanges();
                    return true;
                }
                return false;
            }
        }
}