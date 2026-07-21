package main

import (
	"database/sql"
	"log"
	"os"

	_ "github.com/jackc/pgx/v5/stdlib"
)

func main() {
	// 连接到默认的 postgres 数据库
	dsn := "host=localhost port=5432 user=postgres password=123456 dbname=postgres sslmode=disable"
	db, err := sql.Open("pgx", dsn)
	if err != nil {
		log.Fatalf("连接失败: %v", err)
	}
	defer db.Close()

	// 检查数据库是否存在
	var exists bool
	err = db.QueryRow("SELECT EXISTS(SELECT 1 FROM pg_database WHERE datname = 'aitoys')").Scan(&exists)
	if err != nil {
		log.Fatalf("检查数据库失败: %v", err)
	}

	if exists {
		log.Println("数据库 aitoys 已存在")
		os.Exit(0)
	}

	// 创建数据库
	_, err = db.Exec("CREATE DATABASE aitoys")
	if err != nil {
		log.Fatalf("创建数据库失败: %v", err)
	}
	log.Println("数据库 aitoys 创建成功")
}
