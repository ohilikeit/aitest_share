namespace StockUpSolutions.InventoryApi.Migrations
{
    using StockUpSolutions.InventoryApi.Data;
    using StockUpSolutions.InventoryApi.Models;
    using System;
    using System.Collections.Generic;
    using System.Data.Entity;
    using System.Data.Entity.Migrations;
    using System.Linq;

    internal sealed class Configuration : DbMigrationsConfiguration<StockUpDbContext>
    {
        public Configuration()
        {
            AutomaticMigrationsEnabled = true;
            AutomaticMigrationDataLossAllowed = true;
        }

        protected override void Seed(StockUpDbContext context)
        {
            //  This method will be called after migrating to the latest version.

            //  You can use the DbSet<T>.AddOrUpdate() helper extension method
            //  to avoid creating duplicate seed data.

            if (!context.Products.Any())
            {
                var products = new List<Product>();
                for (int i = 1; i <= 10000; i++) // Seed 10,000 products
                {
                    products.Add(new Product { Name = $"Product {i}", Description = $"Description for Product {i}" });
                }
                context.Products.AddRange(products);
                context.SaveChanges();
            }

            if (!context.Inventories.Any())
            {
                var inventories = new List<Inventory>();
                var random = new Random();
                foreach (var product in context.Products)
                {
                    inventories.Add(new Inventory
                    {
                        ProductId = product.Id,
                        Quantity = random.Next(10, 1000), // Random quantity between 10 and 1000
                        LastUpdated = DateTime.UtcNow
                    });
                }
                context.Inventories.AddRange(inventories);
                context.SaveChanges();
            }
        }
    }
}