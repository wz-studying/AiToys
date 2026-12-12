package main

import (
	"fmt"
	"log"
	"os"

	"aitoys/aitoysapi/manage/database/migrate"
	"aitoys/aitoysapi/manage/database/postgres"
)

func main() {
	command := "up"
	if len(os.Args) > 1 {
		command = os.Args[1]
	}

	pgMgr := postgres.GetPostgresManager()
	if err := pgMgr.EnsureDatabase(); err != nil {
		log.Fatalf("准备数据库失败: %v", err)
	}
	if err := pgMgr.Init(); err != nil {
		log.Fatalf("数据库初始化失败: %v", err)
	}
	defer pgMgr.Close()

	sqlDB, err := pgMgr.GetDB().DB()
	if err != nil {
		log.Fatalf("获取数据库连接失败: %v", err)
	}

	switch command {
	case "up":
		if err := migrate.Up(sqlDB); err != nil {
			log.Fatalf("%v", err)
		}
		fmt.Println("迁移完成")
	case "down":
		if err := migrate.Down(sqlDB); err != nil {
			log.Fatalf("%v", err)
		}
		fmt.Println("已回滚最近一次迁移")
	case "status":
		statuses, err := migrate.Status(sqlDB)
		if err != nil {
			log.Fatalf("%v", err)
		}
		for _, s := range statuses {
			state := "未应用"
			if s.State == "applied" {
				state = "已应用"
			}
			fmt.Printf("%06d %-40s %s\n", s.Source.Version, s.Source.Path, state)
		}
	case "version":
		v, err := migrate.Version(sqlDB)
		if err != nil {
			log.Fatalf("%v", err)
		}
		fmt.Printf("当前版本: %d\n", v)
	default:
		log.Fatalf("未知命令: %s（可用: up / down / status / version）", command)
	}
}
