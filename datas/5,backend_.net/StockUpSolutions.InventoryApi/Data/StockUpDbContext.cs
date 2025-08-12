using System.Data.Entity;
using StockUpSolutions.InventoryApi.Models;

namespace StockUpSolutions.InventoryApi.Data
{
    public class StockUpDbContext : DbContext
    {
        public StockUpDbContext() : base("name=StockUpDbConnection")
        {
        }

        public DbSet<Inventory> Inventories { get; set; }
        public DbSet<Product> Products { get; set; }
        public DbSet<Order> Orders { get; set; }

        protected override void OnModelCreating(DbModelBuilder modelBuilder)
        {
            modelBuilder.Entity<Inventory>()
                .HasRequired(i => i.Product)
                .WithMany()
                .HasForeignKey(i => i.ProductId);

            base.OnModelCreating(modelBuilder);
        }
    }
}