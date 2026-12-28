
import { motion, useReducedMotion } from "framer-motion";

export default function PageTransition({ children }) {
  const reduceMotion = useReducedMotion();

  const variants = {
    initial: {
      opacity: 0,
      y: 35,
      scale: 0.98,
    },

    animate: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: {
        duration: 0.65,
        ease: [0.22, 1, 0.36, 1],
      },
    },

    exit: {
      opacity: 0,
      y: -25,
      scale: 0.98,
      transition: {
        duration: 0.3,
        ease: "easeInOut",
      },
    },
  };

  return (
    <motion.div
      variants={variants}
      initial={reduceMotion ? false : "initial"}
      animate="animate"
      exit={reduceMotion ? undefined : "exit"}
      style={{
        width: "100%",
        minHeight: "100vh",
        backgroundColor: "#FAF9FF",
        position: "relative",
      }}
    >
      {children}
    </motion.div>
  );
}
