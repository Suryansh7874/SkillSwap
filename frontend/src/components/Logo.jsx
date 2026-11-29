
import { BookOpen } from "lucide-react";

const Logo = ({ size = "medium", light = false }) => {
  return (
    <div className={`logo logo-${size} ${light ? "logo-light" : ""}`}>
      <div className="logo-icon">
        <BookOpen />
      </div>

      <span className="logo-text">
        Skill<span>Swap</span>
      </span>
    </div>
  );
};

export default Logo;
