import { Link } from "react-router-dom";
import { FaBalanceScale, FaTimes } from "react-icons/fa";
import { useCompare } from "../../context/CompareContext";
import "./CompareBar.css";

const CompareBar = () => {
  const { compareItems, maxCompare, removeFromCompare, clearCompare } =
    useCompare();

  if (compareItems.length === 0) return null;

  return (
    <div className="compare-bar" role="region" aria-label="Product comparison tray">
      <div className="compare-bar-items">
        <span className="compare-bar-label">
          <FaBalanceScale /> Compare ({compareItems.length}/{maxCompare})
        </span>

        {compareItems.map((item) => (
          <div className="compare-chip" key={item._id}>
            <img
              src={item.image?.url || "/images/nopro.png"}
              alt={item.name}
            />
            <span>{item.name}</span>
            <button
              type="button"
              onClick={() => removeFromCompare(item._id)}
              aria-label={`Remove ${item.name} from compare`}
            >
              <FaTimes />
            </button>
          </div>
        ))}
      </div>

      <div className="compare-bar-actions">
        <button type="button" className="compare-clear-btn" onClick={clearCompare}>
          Clear
        </button>
        <Link to="/compare" className="compare-go-btn">
          Compare Now
        </Link>
      </div>
    </div>
  );
};

export default CompareBar;
