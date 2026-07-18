import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  FaLaptop,
  FaTshirt,
  FaHome,
  FaSprayCan,
  FaDumbbell,
  FaBook,
  FaBolt,
  FaFire,
} from "react-icons/fa";
import client from "../api/client";

const icons = {
  Electronics: <FaLaptop />,
  Fashion: <FaTshirt />,
  Home: <FaHome />,
  Beauty: <FaSprayCan />,
  Sports: <FaDumbbell />,
  Books: <FaBook />,
};

// Editorial circular category strip, styled after boutique lookbook navigation.
export default function CategoryBar() {
  const [categories, setCategories] = useState([]);
  const { category: active } = useParams();

  useEffect(() => {
    client.get("/products/categories").then((r) => setCategories(r.data.categories));
  }, []);

  return (
    <div className="border-b border-brand/10 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-6">
        <div className="no-scrollbar flex items-center justify-start gap-8 overflow-x-auto sm:justify-center sm:gap-10">
          {categories.map((c) => {
            const isActive = active === c;
            return (
              <Link
                key={c}
                to={`/category/${encodeURIComponent(c)}`}
                className="group flex shrink-0 flex-col items-center gap-2.5"
              >
                <span
                  className={`grid h-16 w-16 place-items-center rounded-full text-lg transition sm:h-[70px] sm:w-[70px] ${
                    isActive
                      ? "bg-brand text-cream"
                      : "bg-cream/80 text-brand group-hover:bg-peach"
                  }`}
                >
                  {icons[c] || <FaBolt />}
                </span>
                <span className="text-xs font-medium tracking-wide text-brand/80">{c}</span>
              </Link>
            );
          })}
          <Link to="/products?sort=newest" className="group flex shrink-0 flex-col items-center gap-2.5">
            <span className="grid h-16 w-16 place-items-center rounded-full bg-brand text-base font-semibold text-cream transition group-hover:bg-brand-dark sm:h-[70px] sm:w-[70px]">
              <FaFire />
            </span>
            <span className="text-xs font-medium tracking-wide text-brand/80">Sale</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
