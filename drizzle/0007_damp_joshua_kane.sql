CREATE TABLE `importacao_historico` (
	`id` int AUTO_INCREMENT NOT NULL,
	`tipo` varchar(32) NOT NULL,
	`mesReferencia` varchar(32),
	`nomeArquivo` varchar(256),
	`totalRegistros` int,
	`inseridos` int,
	`atualizados` int,
	`removidos` int,
	`repasseAntes` double,
	`repasseDepois` double,
	`vagasAntes` int,
	`vagasDepois` int,
	`servicosAntes` int,
	`servicosDepois` int,
	`importadoPor` varchar(256),
	`snapshotId` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `importacao_historico_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `importacao_snapshot` (
	`id` int AUTO_INCREMENT NOT NULL,
	`historicoId` int NOT NULL,
	`dados` json NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `importacao_snapshot_id` PRIMARY KEY(`id`)
);
