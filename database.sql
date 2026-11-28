-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Servidor: 127.0.0.1
-- Tiempo de generación: 28-11-2026 a las 22:21:59
-- Versión del servidor: 10.4.32-MariaDB
-- Versión de PHP: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Base de datos: `biblioteca_api`
--

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `libros`
--

CREATE TABLE `libros` (
  `id` int(11) NOT NULL,
  `titulo` varchar(120) NOT NULL,
  `autor` varchar(100) NOT NULL,
  `stock` int(11) NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `libros`
--

INSERT INTO `libros` (`id`, `titulo`, `autor`, `stock`) VALUES
(1, 'Cien años de soledad', 'Gabriel García Márquez', 8),
(2, 'El Quijote', 'Miguel de Cervantes', 4),
(3, 'La sombra del viento', 'Carlos Ruiz Zafón', 8),
(4, '1984', 'George Orwell', 0),
(5, 'Don Juan Tenorio', 'José Zorrilla', 10),
(6, 'Metamorfosis', 'Franza Kafka', 3);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `prestamos`
--

CREATE TABLE `prestamos` (
  `id` int(11) NOT NULL,
  `libro_id` int(11) NOT NULL,
  `estudiante` varchar(100) NOT NULL,
  `fecha_prestamo` datetime DEFAULT current_timestamp(),
  `estado` enum('pendiente','devuelto') DEFAULT 'pendiente',
  `fecha_devolucion` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `prestamos`
--

INSERT INTO `prestamos` (`id`, `libro_id`, `estudiante`, `fecha_prestamo`, `estado`, `fecha_devolucion`) VALUES
(1, 1, 'María Quispe', '2026-11-05 09:00:00', 'pendiente', NULL),
(2, 1, 'Carlos Mamani', '2026-11-06 10:30:00', 'pendiente', NULL),
(4, 3, 'Luis Choque', '2026-11-04 08:00:00', 'devuelto', '2026-11-06 09:00:00'),
(5, 3, 'Elena Rojas', '2026-11-08 14:00:00', 'pendiente', NULL),
(7, 1, 'Moises Ricardo Mariño Fernandez', '2026-11-20 00:00:00', 'devuelto', '2026-11-22 00:00:00'),
(8, 2, 'Moises Mariño', '2026-11-28 16:37:05', 'pendiente', NULL),
(9, 1, 'Moises Mariño', '2026-11-28 16:37:54', 'pendiente', NULL),
(10, 1, '3', '2026-11-28 16:40:49', 'pendiente', NULL);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `usuario`
--

CREATE TABLE `usuario` (
  `id_usuario` int(11) NOT NULL,
  `username` varchar(50) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `rol` varchar(20) NOT NULL DEFAULT 'operador',
  `activo` tinyint(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `usuario`
--

INSERT INTO `usuario` (`id_usuario`, `username`, `password_hash`, `rol`, `activo`) VALUES
(1, 'admin', 'scrypt:32768:8:1$v9u9cu9C3o5t2B64$a440cf8da747cdfe2b886e8cfd8bcd7d9e28bdbb3076bea14be467fcc6239279374baa3cbbd0459fdf343cb09124ce739ea44ebea1cce869915d24f853fb999e', 'admin', 1),
(3, 'operador', 'scrypt:32768:8:1$Vp9921ZaZ2hkSAS5$3ec44f81bebea680509901540a997dda2926d74e7ca3aba5b9ad61d44359b2a1409b520b767d8b493438075d2e708306331c83c0b5d7ad52fb96dba37b38e376', 'operador', 1),
(4, 'estudiante', 'scrypt:32768:8:1$jfyYbgFvJeBC0dAg$f486a32fe9695cb08ea0127d47850d13f2639ad7b3c7417ea0cd7cdcbee34fa849cf09ec389b43897ce9f12ceade4855d9e48cd4427d6ebf57b1949bdd870354', 'estudiante', 1),
(5, 'profesor', 'scrypt:32768:8:1$f727RXdh9YNSgSLG$09af6d9ed8fa066a971c99143e184e013d955ed18b7c25f14b2f24210e769ca7038a83f51277ab40bb791d7bb54b3cc7357a036bc8e62728f96b160d472d4fd3', 'estudiante', 1);

--
-- Índices para tablas volcadas
--

--
-- Indices de la tabla `libros`
--
ALTER TABLE `libros`
  ADD PRIMARY KEY (`id`);

--
-- Indices de la tabla `prestamos`
--
ALTER TABLE `prestamos`
  ADD PRIMARY KEY (`id`),
  ADD KEY `libro_id` (`libro_id`);

--
-- Indices de la tabla `usuario`
--
ALTER TABLE `usuario`
  ADD PRIMARY KEY (`id_usuario`),
  ADD UNIQUE KEY `username` (`username`);

--
-- AUTO_INCREMENT de las tablas volcadas
--

--
-- AUTO_INCREMENT de la tabla `libros`
--
ALTER TABLE `libros`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT de la tabla `prestamos`
--
ALTER TABLE `prestamos`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- AUTO_INCREMENT de la tabla `usuario`
--
ALTER TABLE `usuario`
  MODIFY `id_usuario` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- Restricciones para tablas volcadas
--

--
-- Filtros para la tabla `prestamos`
--
ALTER TABLE `prestamos`
  ADD CONSTRAINT `prestamos_ibfk_1` FOREIGN KEY (`libro_id`) REFERENCES `libros` (`id`);
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
