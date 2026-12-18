import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getAllProducts, deleteProduct } from "../../services/productService";
import Pagination from "../../components/common/Pagination";
import { currency, getEffectivePrice } from "../../utils/formatCurrency";

const Products = () => {
  const [products, setProducts] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalProducts, setTotalProducts] = useState(0);

  const reloadProducts = useCallback(async () => {
    try {
      const data = await getAllProducts({ page, limit: 12 });
      setProducts(data.products || []);
      setTotalPages(data.totalPages || 1);
      setTotalProducts(data.totalProducts || 0);
    } catch (error) {
      console.log(error);
    }
  }, [page]);

  useEffect(() => {
    let ignore = false;
    async function init() {
      try {
        const data = await getAllProducts({ page, limit: 12 });
        if (!ignore) {
          setProducts(data.products || []);
          setTotalPages(data.totalPages || 1);
          setTotalProducts(data.totalProducts || 0);
        }
      } catch (error) {
        console.log(error);
      }
    }
    init();
    return () => {
      ignore = true;
    };
  }, [page]);

  const handleDelete = async (id) => {
    if (!window.confirm("Delete product?")) return;

    try {
      await deleteProduct(id);
      await reloadProducts();
    } catch (error) {
      console.log(error);
    }
  };

  return (
    <div style={{ maxWidth: "1200px", margin: "40px auto", padding: "0 16px" }}>
      <h1>Product Management</h1>

      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr>
            <th>ID</th>
            <th>Name</th>
            <th>Brand</th>
            <th>Price</th>
            <th>Stock</th>
            <th>Action</th>
          </tr>
        </thead>

        <tbody>
          {products.map((product) => (
            <tr key={product._id}>
              <td>{product._id}</td>
              <td>{product.name}</td>
              <td>{product.brand}</td>
              <td>
                {currency(
                  getEffectivePrice(product.price, product.discountPrice)
                )}
              </td>
              <td>{product.stock}</td>
              <td>
                <Link to={`/admin/products/edit/${product._id}`}>Edit</Link>{" "}
                <button onClick={() => handleDelete(product._id)}>
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <Pagination
        currentPage={page}
        totalPages={totalPages}
        totalItems={totalProducts}
        pageSize={12}
        onPageChange={(next) => setPage(next)}
      />
    </div>
  );
};

export default Products;
