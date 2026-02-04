// PageWrapper.jsx
import { motion, AnimatePresence } from 'framer-motion';

// Animation variants for different transition effects
const slideVariants = {
  enter: (direction) => ({
    x: direction > 0 ? 300 : -300,
    opacity: 0
  }),
  center: {
    zIndex: 1,
    x: 0,
    opacity: 1
  },
  exit: (direction) => ({
    zIndex: 0,
    x: direction < 0 ? 300 : -300,
    opacity: 0
  })
};

const fadeVariants = {
  enter: {
    opacity: 0,
    y: 20
  },
  center: {
    opacity: 1,
    y: 0
  },
  exit: {
    opacity: 0,
    y: -20
  }
};

// Determine direction for slide transitions
const getDirection = (currentView, previousView) => {
  const views = ["basicInfo", "riskDetails", "additionalRiskDetail", "quotation"];
  const currentIndex = views.indexOf(currentView);
  const previousIndex = views.indexOf(previousView);
  return currentIndex > previousIndex ? 1 : -1;
};

const PageWrapper = ({ 
  children, 
  currentView, 
  previousView = null,
  transitionType = "slide", // "slide" or "fade"
  className = ""
}) => {
  const direction = previousView ? getDirection(currentView, previousView) : 1;
  const variants = transitionType === "slide" ? slideVariants : fadeVariants;
  
  const transitionConfig = transitionType === "slide" 
    ? {
        x: { type: "spring", stiffness: 300, damping: 30 },
        opacity: { duration: 0.12 }
      }
    : {
        duration: 0.15,
        ease: "easeInOut"
      };

  return (
    <div className={`page-wrapper ${className}`}>
      <AnimatePresence mode="wait" custom={direction}>
        <motion.div
          key={currentView}
          custom={direction}
          variants={variants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={transitionConfig}
          className="w-full h-full"
        >
          {children}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

export default PageWrapper;
