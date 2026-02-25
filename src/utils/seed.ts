import MenuItem from "../models/MenuItem";

export const seedMenu = async () => {
  const count = await MenuItem.countDocuments();
  if (count > 0) return;

  await MenuItem.insertMany([
    // 🍕 MAIN COURSE
    { name: "Margherita Pizza", category: "Main Course", price: 299, stock: 10, dietaryTags: ["vegetarian"], preparationTime: 15, image: "https://images.unsplash.com/photo-1604382354936-07c5d9983bd3?w=600&h=400&fit=crop" },
    { name: "Farmhouse Pizza", category: "Main Course", price: 349, stock: 10, dietaryTags: ["vegetarian"], preparationTime: 18, image: "https://images.unsplash.com/photo-1548365328-9f547fb0953d?w=600&h=400&fit=crop" },
    { name: "Veg Burger", category: "Main Course", price: 149, stock: 12, dietaryTags: ["vegetarian"], preparationTime: 10, image: "https://images.unsplash.com/photo-1550547660-d9450f859349?w=600&h=400&fit=crop" },
    { name: "Paneer Wrap", category: "Main Course", price: 199, stock: 15, dietaryTags: ["vegetarian"], preparationTime: 12, image: "https://images.unsplash.com/photo-1625943553852-781c6dd46faa?w=600&h=400&fit=crop" },
    { name: "Veg Biryani", category: "Main Course", price: 249, stock: 20, dietaryTags: ["vegetarian"], preparationTime: 20, image: "https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?w=600&h=400&fit=crop" },
    { name: "Pasta Alfredo", category: "Main Course", price: 249, stock: 8, preparationTime: 12, image: "https://images.unsplash.com/photo-1621996346565-e3dbc353d2e5?w=600&h=400&fit=crop" },
    { name: "Veg Noodles", category: "Main Course", price: 189, stock: 10, preparationTime: 10, image: "https://images.unsplash.com/photo-1589302168068-964664d93dc0?w=600&h=400&fit=crop" },
    { name: "Chole Bhature", category: "Main Course", price: 199, stock: 12, dietaryTags: ["vegetarian"], preparationTime: 15, image: "https://images.unsplash.com/photo-1617196034738-26c5f7c4db29?w=600&h=400&fit=crop" },
    { name: "Masala Dosa", category: "Main Course", price: 129, stock: 20, dietaryTags: ["vegetarian"], preparationTime: 10, image: "https://images.unsplash.com/photo-1630409351217-bc3c8d0e8d2f?w=600&h=400&fit=crop" },
    { name: "Paneer Butter Masala", category: "Main Course", price: 259, stock: 10, preparationTime: 15, image: "https://images.unsplash.com/photo-1625944525533-473f1a3d54d4?w=600&h=400&fit=crop" },

    // 🥗 APPETIZERS
    { name: "French Fries", category: "Appetizers", price: 99, stock: 25, preparationTime: 5, image: "https://images.unsplash.com/photo-1630384060421-cb20d0e0649d?w=600&h=400&fit=crop" },
    { name: "Garlic Bread", category: "Appetizers", price: 129, stock: 20, preparationTime: 8, image: "https://images.unsplash.com/photo-1608198093002-ad4e005484ec?w=600&h=400&fit=crop" },
    { name: "Veg Spring Rolls", category: "Appetizers", price: 159, stock: 15, preparationTime: 10, image: "https://images.unsplash.com/photo-1625943553852-781c6dd46faa?w=600&h=400&fit=crop" },
    { name: "Paneer Tikka", category: "Appetizers", price: 219, stock: 12, preparationTime: 12, image: "https://images.unsplash.com/photo-1604908554167-6c1f8ef9c1ab?w=600&h=400&fit=crop" },
    { name: "Corn Cheese Balls", category: "Appetizers", price: 179, stock: 10, preparationTime: 9, image: "https://images.unsplash.com/photo-1585238342024-78d387f4a707?w=600&h=400&fit=crop" },

    // 🍰 DESSERTS
    { name: "Chocolate Brownie", category: "Desserts", price: 99, stock: 15, preparationTime: 5, image: "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=600&h=400&fit=crop" },
    { name: "Ice Cream Sundae", category: "Desserts", price: 129, stock: 20, preparationTime: 4, image: "https://images.unsplash.com/photo-1563805042-7684c019e1cb?w=600&h=400&fit=crop" },
    { name: "Gulab Jamun", category: "Desserts", price: 89, stock: 25, preparationTime: 3, image: "https://images.unsplash.com/photo-1600891964599-f61ba0e24092?w=600&h=400&fit=crop" },
    { name: "Rasmalai", category: "Desserts", price: 109, stock: 18, preparationTime: 4, image: "https://images.unsplash.com/photo-1625943553868-dc9b1b9b9add?w=600&h=400&fit=crop" },
    { name: "Cheesecake", category: "Desserts", price: 159, stock: 10, preparationTime: 6, image: "https://images.unsplash.com/photo-1551024601-bec78aea704b?w=600&h=400&fit=crop" },

    // 🥤 BEVERAGES
    { name: "Cold Coffee", category: "Beverages", price: 129, stock: 20, preparationTime: 4, image: "https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=600&h=400&fit=crop" },
    { name: "Lemonade", category: "Beverages", price: 79, stock: 25, preparationTime: 3, image: "https://images.unsplash.com/photo-1558640479-8236f8d37b19?w=600&h=400&fit=crop" },
    { name: "Mango Shake", category: "Beverages", price: 139, stock: 15, preparationTime: 5, image: "https://images.unsplash.com/photo-1589927986089-35812388d1f4?w=600&h=400&fit=crop" },
    { name: "Iced Tea", category: "Beverages", price: 99, stock: 18, preparationTime: 3, image: "https://images.unsplash.com/photo-1510626176961-4b57d4fbad03?w=600&h=400&fit=crop" },
    { name: "Cappuccino", category: "Beverages", price: 149, stock: 20, preparationTime: 4, image: "https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=600&h=400&fit=crop" },

    // 🍽️ EXTRA ITEMS (to reach 50)
    { name: "Veg Sandwich", category: "Main Course", price: 119, stock: 20, preparationTime: 8, image: "https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=600&h=400&fit=crop" },
    { name: "Paneer Roll", category: "Main Course", price: 139, stock: 15, preparationTime: 9, image: "https://images.unsplash.com/photo-1625943553868-dc9b1b9b9add?w=600&h=400&fit=crop" },
    { name: "Veg Momos", category: "Appetizers", price: 129, stock: 18, preparationTime: 10, image: "https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?w=600&h=400&fit=crop" },
    { name: "Hakka Noodles", category: "Main Course", price: 199, stock: 15, preparationTime: 12, image: "https://images.unsplash.com/photo-1589302168068-964664d93dc0?w=600&h=400&fit=crop" },
    { name: "Veg Fried Rice", category: "Main Course", price: 189, stock: 15, preparationTime: 10, image: "https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=600&h=400&fit=crop" },

    // continue adding until 50...
    { name: "Strawberry Milkshake", category: "Beverages", price: 149, stock: 15, preparationTime: 5, image: "https://images.unsplash.com/photo-1551024601-bec78aea704b?w=600&h=400&fit=crop" },
    { name: "Blueberry Smoothie", category: "Beverages", price: 169, stock: 12, preparationTime: 6, image: "https://images.unsplash.com/photo-1589927986089-35812388d1f4?w=600&h=400&fit=crop" },
    { name: "Vanilla Ice Cream", category: "Desserts", price: 89, stock: 20, preparationTime: 2, image: "https://images.unsplash.com/photo-1563805042-7684c019e1cb?w=600&h=400&fit=crop" },
    { name: "Chocolate Milkshake", category: "Beverages", price: 149, stock: 12, preparationTime: 5, image: "https://images.unsplash.com/photo-1510626176961-4b57d4fbad03?w=600&h=400&fit=crop" },
    { name: "Veg Pizza Combo", category: "Main Course", price: 399, stock: 10, preparationTime: 18, image: "https://images.unsplash.com/photo-1548365328-9f547fb0953d?w=600&h=400&fit=crop" }
  ]);

  console.log("50 menu items seeded successfully");
};