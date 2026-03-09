-- ============================================
-- College Portal ERP - MySQL Schema
-- Run this ONCE before starting the backend
-- ============================================

CREATE DATABASE IF NOT EXISTS college_portal;
USE college_portal;

-- The tables below are auto-created by Hibernate (spring.jpa.hibernate.ddl-auto=update)
-- This script is for reference / manual setup

-- Seed default admin (password: Admin@123)
-- Inserted automatically by DataInitializer.java on first boot

-- Example test data:
-- INSERT INTO departments (name, code, description, is_active) VALUES 
--   ('Computer Science', 'CSE', 'CS Department', 1),
--   ('Electronics', 'ECE', 'Electronics Department', 1);

SELECT 'Schema ready! Run the Spring Boot backend to auto-create tables.' as INFO;
